import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { getViewer, isStaffRole, requireAdmin } from "../lib/auth.ts";
import { lessonKindValidator, questionValidator } from "../schema.ts";
import { recordActivity } from "../lib/push.ts";
import { lessonHasContent } from "../lib/lessons.ts";
import { courseIsLive, lessonIsLive } from "../lib/visibility.ts";
import { refreshUnitFiles } from "../lib/units.ts";
import { lockedLessonIds } from "../lib/progressCodes.ts";
import { enrolmentForProgramme, hasProgrammeAccess, lockKind, lockMessage } from "../lib/access.ts";

export const listProgrammes = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await getViewer(ctx);
    const all = (await ctx.db.query("programmes").take(50)).filter((p) => !p.archived);
    if (viewer && (viewer.role === "admin" || viewer.role === "owner")) {
      return all;
    }
    return all.filter((p) => p.isPublished);
  },
});

export const getProgramme = query({
  args: { programmeId: v.id("programmes") },
  handler: async (ctx, args) => {
    const programme = await ctx.db.get("programmes", args.programmeId);
    if (!programme) return null;
    const viewer = await getViewer(ctx);
    const staff = viewer !== null && isStaffRole(viewer.role);
    const all = await ctx.db
      .query("courses")
      .withIndex("by_programme", (q) => q.eq("programmeId", args.programmeId))
      .take(200);
    // Staff preview drafts; students only see what has been published. Archived material is never listed here.
    const courses = all.filter((c) => c.section !== "archive" && (staff || courseIsLive(c)));
    courses.sort((a, b) => a.level - b.level || a.order - b.order);
    return { programme, courses };
  },
});

// Admin overview: every course with how many of its lessons already have real content.
export const adminOutline = query({
  args: { programmeId: v.id("programmes") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    // Archived courses live in the Archive section of the programme view; everything else is listed here.
    const courses = (
      await ctx.db
        .query("courses")
        .withIndex("by_programme", (q) => q.eq("programmeId", args.programmeId))
        .take(200)
    ).filter((c) => c.section !== "archive");
    courses.sort((a, b) => a.level - b.level || a.order - b.order);
    return await Promise.all(
      courses.map(async (c) => {
        const lessons = await ctx.db
          .query("lessons")
          .withIndex("by_course", (q) => q.eq("courseId", c._id))
          .take(100);
        const readyCount = lessons.filter((l) => lessonHasContent(l.body)).length;
        return { ...c, lessonCount: lessons.length, readyCount };
      }),
    );
  },
});

// Course outline is shown to any signed-in student. Lesson content only reaches students whose place is open,
// except preview lessons, which anyone signed in can study.
export const getCourse = query({
  args: { courseId: v.id("courses") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return null;
    const course = await ctx.db.get("courses", args.courseId);
    if (!course) return null;
    const staff = isStaffRole(viewer.role);
    if (!staff && !courseIsLive(course)) return null;
    const access = staff ? { enrolment: null, open: true } : await enrolmentForProgramme(ctx, viewer._id, course.programmeId);
    const allLessons = (
      await ctx.db
        .query("lessons")
        .withIndex("by_course", (q) => q.eq("courseId", args.courseId))
        .take(200)
    ).filter((l) => staff || lessonIsLive(l));
    allLessons.sort((a, b) => a.order - b.order);
    const hasPreview = allLessons.some((l) => l.isPreview);
    // No place and nothing to preview: keep the old locked screen.
    if (!access.open && !hasPreview) return { course, locked: true as const, lockReason: lockMessage(access.enrolment), lockKind: lockKind(access.enrolment) };
    // Closed lessons keep their title so the outline still reads, but their content never leaves the server.
    const paywalled = new Set(access.open ? [] : allLessons.filter((l) => !l.isPreview).map((l) => l._id));
    const lessons = allLessons.map((l) => (paywalled.has(l._id) ? { ...l, body: "", mediaUrl: undefined, steps: undefined } : l));
    const progress = await ctx.db
      .query("lessonProgress")
      .withIndex("by_user", (q) => q.eq("userId", viewer._id))
      .take(1000);
    // Ignore progress on lessons the school has since deleted, so the bar never exceeds 100%.
    const lessonIds = new Set(lessons.map((l) => l._id));
    const completedLessonIds = progress
      .filter((p) => p.courseId === args.courseId && lessonIds.has(p.lessonId))
      .map((p) => p.lessonId);
    const openUnitIds = new Set(lessons.filter((l) => !paywalled.has(l._id) && l.unitId).map((l) => l.unitId));
    // Lesson details for coded courses. Unapproved verses never leave the server for students.
    const units = (
      await ctx.db.query("units").withIndex("by_course", (q) => q.eq("courseId", args.courseId)).take(50)
    )
      .filter((u) => staff || u.status === "published")
      .sort((a, b) => a.order - b.order)
      .map((u) => {
        const shown = { ...u, scriptures: staff ? u.scriptures : u.scriptures.filter((s) => !s.pending) };
        return access.open || openUnitIds.has(u._id) ? shown : { ...shown, learn: "", books: [], scriptures: [] };
      });
    const books = units.length ? await ctx.db.query("books").take(20) : [];
    const resources = access.open
      ? (await ctx.db.query("courseResources").withIndex("by_course", (q) => q.eq("courseId", args.courseId)).take(20))
          .filter((r) => staff || r.status === "published")
          .map((r) => ({ _id: r._id, slot: r.slot, fileName: r.fileName, url: r.url, status: r.status }))
      : [];
    // Per-cohort "Lessons must be taken in order". Staff are never locked.
    const lockedLessonIdList = staff || !access.open ? [] : [...(await lockedLessonIds(ctx, viewer._id, course))].filter((id) => lessonIds.has(id));
    return {
      course,
      locked: false as const,
      lessons,
      completedLessonIds,
      units,
      books,
      staff,
      resources,
      lockedLessonIds: lockedLessonIdList,
      paywalledLessonIds: [...paywalled],
      lockReason: access.open ? null : lockMessage(access.enrolment),
      lockKind: access.open ? null : lockKind(access.enrolment),
    };
  },
});

export const createProgramme = mutation({
  args: {
    title: v.string(),
    description: v.string(),
    tuition: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.insert("programmes", { ...args, isPublished: false });
  },
});

export const setProgrammePublished = mutation({
  args: { programmeId: v.id("programmes"), isPublished: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch("programmes", args.programmeId, { isPublished: args.isPublished });
    return null;
  },
});

export const createCourse = mutation({
  args: {
    programmeId: v.id("programmes"),
    level: v.number(),
    title: v.string(),
    description: v.string(),
    outcome: v.string(),
    source: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db
      .query("courses")
      .withIndex("by_programme", (q) => q.eq("programmeId", args.programmeId))
      .take(100);
    return await ctx.db.insert("courses", {
      ...args,
      order: existing.length + 1,
    });
  },
});

export const createLesson = mutation({
  args: {
    courseId: v.id("courses"),
    title: v.string(),
    kind: lessonKindValidator,
    body: v.string(),
    mediaUrl: v.optional(v.string()),
    steps: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    if (!args.title.trim()) throw new ConvexError({ code: "BAD_REQUEST", message: "Give the lesson a title" });
    const existing = await ctx.db
      .query("lessons")
      .withIndex("by_course", (q) => q.eq("courseId", args.courseId))
      .take(100);
    const last = existing.reduce((max, l) => Math.max(max, l.order), 0);
    return await ctx.db.insert("lessons", { ...args, order: last + 1 });
  },
});

export const updateLesson = mutation({
  args: {
    lessonId: v.id("lessons"),
    title: v.string(),
    kind: v.optional(lessonKindValidator),
    body: v.string(),
    mediaUrl: v.optional(v.string()),
    steps: v.optional(v.array(v.string())),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const { lessonId, kind, ...rest } = args;
    const lesson = await ctx.db.get("lessons", lessonId);
    if (!lesson) throw new ConvexError({ code: "NOT_FOUND", message: "Lesson not found" });
    if (!rest.title.trim()) throw new ConvexError({ code: "BAD_REQUEST", message: "Give the lesson a title" });
    // patch with undefined clears optional fields, so removing a link or steps works.
    await ctx.db.patch("lessons", lessonId, { ...rest, kind: kind ?? lesson.kind });
    await refreshUnitFiles(ctx, lesson.unitId);
    return null;
  },
});

// Rewrites the order of every lesson in the course so gaps or duplicates from older data are fixed too.
export const moveLesson = mutation({
  args: { lessonId: v.id("lessons"), direction: v.union(v.literal("up"), v.literal("down")) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const lesson = await ctx.db.get("lessons", args.lessonId);
    if (!lesson) throw new ConvexError({ code: "NOT_FOUND", message: "Lesson not found" });
    const lessons = await ctx.db
      .query("lessons")
      .withIndex("by_course", (q) => q.eq("courseId", lesson.courseId))
      .take(100);
    lessons.sort((a, b) => a.order - b.order || a._creationTime - b._creationTime);
    const from = lessons.findIndex((l) => l._id === lesson._id);
    const to = args.direction === "up" ? from - 1 : from + 1;
    if (to < 0 || to >= lessons.length) return null;
    [lessons[from], lessons[to]] = [lessons[to], lessons[from]];
    for (const [i, l] of lessons.entries()) {
      if (l.order !== i + 1) await ctx.db.patch("lessons", l._id, { order: i + 1 });
    }
    return null;
  },
});

export const deleteLesson = mutation({
  args: { lessonId: v.id("lessons") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete("lessons", args.lessonId);
    return null;
  },
});

export const updateCourse = mutation({
  args: {
    courseId: v.id("courses"),
    level: v.number(),
    title: v.string(),
    description: v.string(),
    outcome: v.string(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const { courseId, ...rest } = args;
    if (!rest.title.trim()) throw new ConvexError({ code: "BAD_REQUEST", message: "Give the course a title" });
    await ctx.db.patch("courses", courseId, rest);
    return null;
  },
});

export const generateLessonUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

// Turns an uploaded file into a permanent link that is saved as the lesson's media.
export const lessonFileUrl = mutation({
  args: { storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const url = await ctx.storage.getUrl(args.storageId);
    if (!url) throw new ConvexError({ code: "NOT_FOUND", message: "Upload not found" });
    return url;
  },
});

export const createAssessment = mutation({
  args: {
    courseId: v.id("courses"),
    title: v.string(),
    kind: v.union(
      v.literal("quiz"),
      v.literal("assignment"),
      v.literal("reflection"),
    ),
    instructions: v.string(),
    passMark: v.number(),
    questions: v.optional(v.array(questionValidator)),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    if (args.kind === "quiz" && (args.questions ?? []).length === 0) {
      throw new ConvexError({
        code: "BAD_REQUEST",
        message: "A quiz needs at least one question",
      });
    }
    return await ctx.db.insert("assessments", args);
  },
});

export const markLessonComplete = mutation({
  args: { lessonId: v.id("lessons") },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) {
      throw new ConvexError({ code: "UNAUTHENTICATED", message: "Sign in" });
    }
    const lesson = await ctx.db.get("lessons", args.lessonId);
    if (!user || !lesson) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Not found" });
    }
    const course = await ctx.db.get("courses", lesson.courseId);
    if (course && !isStaffRole(user.role) && !lesson.isPreview && !(await hasProgrammeAccess(ctx, user._id, course.programmeId))) {
      throw new ConvexError({ code: "FORBIDDEN", message: "This lesson is not open to you yet." });
    }
    if (course && !isStaffRole(user.role) && (await lockedLessonIds(ctx, user._id, course)).has(lesson._id)) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Finish the earlier lessons first. Your cohort takes lessons in order." });
    }
    const existing = await ctx.db
      .query("lessonProgress")
      .withIndex("by_user_and_lesson", (q) =>
        q.eq("userId", user._id).eq("lessonId", args.lessonId),
      )
      .unique();
    if (!existing) {
      await ctx.db.insert("lessonProgress", {
        userId: user._id,
        lessonId: args.lessonId,
        courseId: lesson.courseId,
      });
    }
    await recordActivity(ctx, user._id);
    return null;
  },
});

// Lessons done and lessons published per course for the signed-in student, for the Learn path.
export const myCourseProgress = query({
  args: { programmeId: v.id("programmes") },
  handler: async (ctx, args) => {
    const viewer = await getViewer(ctx);
    if (!viewer) return {};
    const courses = (await ctx.db.query("courses").withIndex("by_programme", (q) => q.eq("programmeId", args.programmeId)).take(200))
      .filter((c) => c.section !== "archive" && courseIsLive(c));
    const done = await ctx.db.query("lessonProgress").withIndex("by_user", (q) => q.eq("userId", viewer._id)).take(2000);
    const doneBy = new Map<string, number>();
    for (const d of done) doneBy.set(d.courseId, (doneBy.get(d.courseId) ?? 0) + 1);
    const out: Record<string, { done: number; total: number }> = {};
    for (const c of courses) {
      const lessons = (await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", c._id)).take(100)).filter((l) => lessonIsLive(l));
      out[c._id] = { done: Math.min(doneBy.get(c._id) ?? 0, lessons.length), total: lessons.length };
    }
    return out;
  },
});
