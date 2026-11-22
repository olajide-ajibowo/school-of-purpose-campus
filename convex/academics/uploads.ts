import { ConvexError, v } from "convex/values";
import type { Infer } from "convex/values";
import { internalMutation, mutation, query } from "../_generated/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { requireAdmin } from "../lib/auth.ts";
import { compareCodes } from "../lib/curriculum.ts";
import { refreshUnitFiles, unitItems } from "../lib/units.ts";
import { RESOURCE_SLOTS, slotsForCourse, type ResourceSlot } from "../lib/uploadNames.ts";
import { uploadKindValidator, uploadSnapshotValidator } from "../schema.ts";

type Snapshot = Infer<typeof uploadSnapshotValidator>;
// Notes are stored on the lesson document, which must stay under 1 MB.
const MAX_NOTE_CHARS = 600_000;

async function codedCourses(ctx: QueryCtx) {
  const rows = await ctx.db.query("courses").take(300);
  return rows.filter((c) => c.code && c.section !== "archive").sort((a, b) => compareCodes(a.code!, b.code!));
}

async function unitByCode(ctx: QueryCtx, code: string) {
  const unit = await ctx.db.query("units").withIndex("by_code", (q) => q.eq("code", code)).first();
  if (!unit) throw new ConvexError({ code: "NOT_FOUND", message: `There is no lesson ${code}` });
  return unit;
}

// Fills in the three ticks for lessons saved before uploads existed. Safe to run again.
export const backfillFiles = internalMutation({
  args: {},
  handler: async (ctx) => {
    const units = await ctx.db.query("units").take(300);
    for (const u of units) await refreshUnitFiles(ctx, u._id);
    return units.length;
  },
});

// Everything the uploads page needs: 73 lessons with 3 ticks, course resources, and recent history.
export const board = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const courses = await codedCourses(ctx);
    const [units, resources, versions] = await Promise.all([
      ctx.db.query("units").take(300),
      ctx.db.query("courseResources").take(100),
      ctx.db.query("uploadVersions").order("desc").take(40),
    ]);
    return {
      courses: courses.map((c) => ({
        _id: c._id,
        code: c.code!,
        title: c.title,
        level: c.level,
        draft: Boolean(c.draft),
        units: units
          .filter((u) => u.courseId === c._id)
          .sort((a, b) => a.order - b.order)
          .map((u) => ({
            _id: u._id,
            code: u.code,
            title: u.title,
            worksheet: u.worksheet,
            status: u.status,
            files: u.files ?? { video: false, noteText: false, notePdf: false },
          })),
        resources: slotsForCourse(c.code!).map((slot) => {
          const row = resources.find((r) => r.courseId === c._id && r.slot === slot);
          return { slot, label: RESOURCE_SLOTS[slot].label, fileName: row?.fileName ?? null, url: row?.url ?? null, status: row?.status ?? null };
        }),
      })),
      history: versions.map((h) => ({
        _id: h._id,
        code: h.code,
        kind: h.kind,
        fileName: h.fileName,
        size: h.size,
        createdAt: h.createdAt,
        undoneAt: h.undoneAt ?? null,
      })),
    };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const startBatch = mutation({
  args: {},
  handler: async (ctx) => {
    const admin = await requireAdmin(ctx);
    return await ctx.db.insert("uploadBatches", { authorId: admin._id, createdAt: new Date().toISOString() });
  },
});

async function fileUrl(ctx: MutationCtx, storageId: Id<"_storage"> | undefined) {
  if (!storageId) throw new ConvexError({ code: "BAD_REQUEST", message: "The file did not upload" });
  const url = await ctx.storage.getUrl(storageId);
  if (!url) throw new ConvexError({ code: "NOT_FOUND", message: "Upload not found. Try the file again." });
  return url;
}

async function saveResource(ctx: MutationCtx, course: Doc<"courses">, slot: ResourceSlot, storageId: Id<"_storage">, url: string, fileName: string) {
  const existing = (await ctx.db.query("courseResources").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(20)).find(
    (r) => r.slot === slot,
  );
  const before: Snapshot = existing
    ? { exists: true, storageId: existing.storageId, mediaUrl: existing.url, fileName: existing.fileName, draft: existing.status === "draft" }
    : { exists: false };
  const after: Snapshot = { exists: true, storageId, mediaUrl: url, fileName, draft: true };
  if (existing) {
    await ctx.db.patch("courseResources", existing._id, { storageId, url, fileName, status: "draft" });
    return { resourceId: existing._id, before, after };
  }
  const resourceId = await ctx.db.insert("courseResources", { courseId: course._id, slot, storageId, url, fileName, status: "draft" });
  return { resourceId, before, after };
}

// Saves one confirmed file. The lesson goes back to Draft so students only see it once the school publishes.
export const saveFile = mutation({
  args: {
    batchId: v.id("uploadBatches"),
    code: v.string(),
    kind: uploadKindValidator,
    fileName: v.string(),
    size: v.number(),
    storageId: v.optional(v.id("_storage")),
    text: v.optional(v.string()),
    slot: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const base = { batchId: args.batchId, code: args.code, kind: args.kind, fileName: args.fileName, size: args.size, createdAt: new Date().toISOString() };

    if (args.kind === "resource") {
      const course = (await codedCourses(ctx)).find((c) => c.code === args.code);
      if (!course) throw new ConvexError({ code: "NOT_FOUND", message: `There is no course ${args.code}` });
      const slot = slotsForCourse(args.code).find((s) => s === args.slot);
      if (!slot) throw new ConvexError({ code: "BAD_REQUEST", message: "That resource slot is not in this course" });
      const url = await fileUrl(ctx, args.storageId);
      const saved = await saveResource(ctx, course, slot, args.storageId!, url, args.fileName);
      await ctx.db.insert("uploadVersions", { ...base, courseId: course._id, resourceId: saved.resourceId, before: saved.before, after: saved.after });
      return null;
    }

    const unit = await unitByCode(ctx, args.code);
    const items = await unitItems(ctx, unit);
    const item = args.kind === "video" ? items.video : items.notes;
    if (!item) throw new ConvexError({ code: "NOT_FOUND", message: `Lesson ${args.code} has no ${args.kind === "video" ? "video" : "notes"} item` });

    const before: Snapshot = { mediaUrl: item.mediaUrl, draft: item.draft, unitStatus: unit.status };
    const after: Snapshot = { mediaUrl: item.mediaUrl, draft: true, unitStatus: "draft" };
    if (args.kind === "noteText") {
      const text = (args.text ?? "").replace(/\r\n/g, "\n").trim();
      if (!text) throw new ConvexError({ code: "BAD_REQUEST", message: "The notes file is empty" });
      if (text.length > MAX_NOTE_CHARS) throw new ConvexError({ code: "BAD_REQUEST", message: "The notes file is too long. Split it or use a PDF." });
      before.bodyBackupId = await ctx.db.insert("noteBackups", { text: item.body });
      await ctx.db.patch("lessons", item._id, { body: text, draft: true });
    } else {
      const url = await fileUrl(ctx, args.storageId);
      after.mediaUrl = url;
      after.storageId = args.storageId;
      await ctx.db.patch("lessons", item._id, { mediaUrl: url, draft: true });
    }
    await ctx.db.patch("units", unit._id, { status: "draft" });
    await refreshUnitFiles(ctx, unit._id);
    await ctx.db.insert("uploadVersions", { ...base, courseId: unit.courseId, lessonId: item._id, before, after });
    return null;
  },
});

// Undo puts back exactly what was there before. The uploaded file itself is kept.
export const undo = mutation({
  args: { versionId: v.id("uploadVersions") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const version = await ctx.db.get("uploadVersions", args.versionId);
    if (!version) throw new ConvexError({ code: "NOT_FOUND", message: "Change not found" });
    if (version.undoneAt) throw new ConvexError({ code: "CONFLICT", message: "This change was already undone" });
    const target = version.lessonId ?? version.resourceId;
    const textChange = version.kind === "noteText";
    const newer = (await ctx.db.query("uploadVersions").withIndex("by_code", (q) => q.eq("code", version.code)).take(200)).find(
      (o) =>
        !o.undoneAt &&
        o._creationTime > version._creationTime &&
        (o.lessonId ?? o.resourceId) === target &&
        (o.kind === "noteText") === textChange,
    );
    if (newer) throw new ConvexError({ code: "CONFLICT", message: `A newer upload (${newer.fileName}) replaced this. Undo that one first.` });

    const b = version.before;
    if (version.lessonId) {
      const item = await ctx.db.get("lessons", version.lessonId);
      if (!item) throw new ConvexError({ code: "NOT_FOUND", message: "The lesson item no longer exists" });
      if (textChange) {
        const backup = b.bodyBackupId ? await ctx.db.get("noteBackups", b.bodyBackupId) : null;
        if (!backup) throw new ConvexError({ code: "NOT_FOUND", message: "The earlier notes could not be found" });
        await ctx.db.patch("lessons", item._id, { body: backup.text });
      } else {
        await ctx.db.patch("lessons", item._id, { mediaUrl: b.mediaUrl });
      }
      await refreshUnitFiles(ctx, item.unitId);
    } else if (version.resourceId) {
      const row = await ctx.db.get("courseResources", version.resourceId);
      if (row && !b.exists) await ctx.db.delete("courseResources", row._id);
      else if (row && b.storageId && b.mediaUrl && b.fileName) {
        await ctx.db.patch("courseResources", row._id, { storageId: b.storageId, url: b.mediaUrl, fileName: b.fileName, status: b.draft ? "draft" : "published" });
      }
    }
    await ctx.db.patch("uploadVersions", version._id, { undoneAt: new Date().toISOString() });
    return null;
  },
});

async function setUnitPublished(ctx: MutationCtx, unit: Doc<"units">, published: boolean) {
  const items = await unitItems(ctx, unit);
  for (const item of [items.video, items.notes]) {
    if (item) await ctx.db.patch("lessons", item._id, { draft: !published });
  }
  await ctx.db.patch("units", unit._id, { status: published ? "published" : "draft" });
}

export const setLessonPublished = mutation({
  args: { unitId: v.id("units"), published: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const unit = await ctx.db.get("units", args.unitId);
    if (!unit) throw new ConvexError({ code: "NOT_FOUND", message: "Lesson not found" });
    await setUnitPublished(ctx, unit, args.published);
    return null;
  },
});

// Publishes every lesson and resource in the course, and the course itself.
export const publishCourse = mutation({
  args: { courseId: v.id("courses") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const course = await ctx.db.get("courses", args.courseId);
    if (!course) throw new ConvexError({ code: "NOT_FOUND", message: "Course not found" });
    const units = await ctx.db.query("units").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(50);
    for (const u of units) await setUnitPublished(ctx, u, true);
    const resources = await ctx.db.query("courseResources").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(20);
    for (const r of resources) await ctx.db.patch("courseResources", r._id, { status: "published" });
    if (course.draft) await ctx.db.patch("courses", course._id, { draft: false });
    return { lessons: units.length, resources: resources.length };
  },
});
