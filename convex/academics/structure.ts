import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "../_generated/server";
import type { MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { requireAdmin } from "../lib/auth.ts";
import { compareCodes, parseCurriculum } from "../lib/curriculum.ts";
import { BOOKS } from "../lib/curriculumData.ts";
import { LESSON_PLACEHOLDER } from "../lib/lessons.ts";

const MAIN_PROGRAMME = "School of Purpose Programme";
const OLD_PROGRAMME = "Purpose Foundation";
const ELECTIVE_MATCH = /marriage blueprint/i;
// New courses sort after the older ones within each phase until Stage 2 archives the old set.
const NEW_ORDER_BASE = 1000;

// Every table the restructure touches, saved as JSON before anything changes.
export async function takeBackup(ctx: MutationCtx, label: string) {
  const tables = {
    programmes: await ctx.db.query("programmes").take(100),
    courses: await ctx.db.query("courses").take(500),
    lessons: await ctx.db.query("lessons").take(2000),
    units: await ctx.db.query("units").take(500),
    lessonProgress: await ctx.db.query("lessonProgress").take(5000),
    enrolments: await ctx.db.query("enrolments").take(2000),
    assessments: await ctx.db.query("assessments").take(1000),
    submissions: await ctx.db.query("submissions").take(3000),
  };
  const counts = Object.fromEntries(Object.entries(tables).map(([k, rows]) => [k, rows.length]));
  return await ctx.db.insert("curriculumBackups", { label, createdAt: new Date().toISOString(), counts, data: JSON.stringify(tables) });
}

// Stage 1: backup, then add the new structure as Draft beside the current courses. Nothing is deleted or hidden from students.
export const buildStructure = internalMutation({
  args: {},
  handler: async (ctx): Promise<{ backupId: Id<"curriculumBackups">; courses: number; units: number; items: number }> => {
    const programmes = await ctx.db.query("programmes").take(100);
    const main = programmes.find((p) => p.title === MAIN_PROGRAMME);
    if (!main) throw new ConvexError({ code: "NOT_FOUND", message: "Main programme not found" });
    const existing = await ctx.db.query("units").first();
    if (existing) throw new ConvexError({ code: "CONFLICT", message: "The new structure already exists" });

    const backupId = await takeBackup(ctx, "Before the 73-lesson restructure (Stage 1)");

    // The unpublished second programme goes to the Archive.
    for (const p of programmes.filter((p) => p.title === OLD_PROGRAMME)) {
      await ctx.db.patch("programmes", p._id, { archived: true, isPublished: false });
    }

    const courses = await ctx.db.query("courses").withIndex("by_programme", (q) => q.eq("programmeId", main._id)).take(200);
    for (const c of courses) {
      await ctx.db.patch("courses", c._id, { section: ELECTIVE_MATCH.test(c.title) ? "electives" : "programme" });
    }

    for (const b of BOOKS) {
      const found = await ctx.db.query("books").withIndex("by_abbr", (q) => q.eq("abbr", b.abbr)).unique();
      if (!found) await ctx.db.insert("books", { abbr: b.abbr, title: b.title });
    }

    let courseCount = 0;
    let unitCount = 0;
    let itemCount = 0;
    for (const phase of parseCurriculum()) {
      const row = await ctx.db.query("phases").withIndex("by_level", (q) => q.eq("level", phase.level)).unique();
      const fields = { level: phase.level, name: phase.name, tagline: phase.tagline, intro: phase.intro };
      if (row) await ctx.db.patch("phases", row._id, fields);
      else await ctx.db.insert("phases", fields);

      for (const [ci, course] of phase.courses.entries()) {
        const courseId = await ctx.db.insert("courses", {
          programmeId: main._id,
          level: phase.level,
          order: NEW_ORDER_BASE + ci + 1,
          code: course.code,
          title: course.title,
          description: course.outcome,
          outcome: course.outcome,
          source: "School of Purpose",
          draft: true,
          section: "programme",
        });
        courseCount++;
        for (const [ui, unit] of course.units.entries()) {
          const unitId = await ctx.db.insert("units", {
            courseId,
            code: unit.code,
            title: unit.title,
            order: ui + 1,
            worksheet: unit.worksheet,
            learn: unit.learn,
            books: unit.books,
            scriptures: unit.scriptures,
            status: "draft",
          });
          unitCount++;
          // Each lesson is studied as two items: the video, then the notes (or worksheet).
          await ctx.db.insert("lessons", { courseId, unitId, order: ui * 2 + 1, title: `${unit.code} ${unit.title}`, kind: "video", body: "", draft: true });
          await ctx.db.insert("lessons", {
            courseId,
            unitId,
            order: ui * 2 + 2,
            title: `${unit.code} ${unit.worksheet ? "Worksheet" : "Lesson notes"}`,
            kind: unit.worksheet ? "worksheet" : "reading",
            body: LESSON_PLACEHOLDER,
            draft: true,
          });
          itemCount += 2;
        }
      }
    }
    return { backupId, courses: courseCount, units: unitCount, items: itemCount };
  },
});

// Admin view of the new structure: phases, coded courses and lesson shells, plus Electives and Archive.
export const structure = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const [phases, books, programmes, courses, units, backups] = await Promise.all([
      ctx.db.query("phases").take(10),
      ctx.db.query("books").take(20),
      ctx.db.query("programmes").take(50),
      ctx.db.query("courses").take(300),
      ctx.db.query("units").take(300),
      ctx.db.query("curriculumBackups").order("desc").take(5),
    ]);
    const coded = courses.filter((c) => c.code).sort((a, b) => compareCodes(a.code!, b.code!));
    const unitsByCourse = new Map<string, typeof units>();
    for (const u of [...units].sort((a, b) => compareCodes(a.code, b.code))) {
      unitsByCourse.set(u.courseId, [...(unitsByCourse.get(u.courseId) ?? []), u]);
    }
    return {
      phases: phases.sort((a, b) => a.level - b.level).map((p) => ({
        ...p,
        courses: coded.filter((c) => c.level === p.level).map((c) => ({ ...c, units: unitsByCourse.get(c._id) ?? [] })),
      })),
      books: books.sort((a, b) => BOOKS.findIndex((x) => x.abbr === a.abbr) - BOOKS.findIndex((x) => x.abbr === b.abbr)),
      electives: courses.filter((c) => c.section === "electives"),
      archive: {
        courses: courses.filter((c) => c.section === "archive"),
        programmes: programmes.filter((p) => p.archived),
      },
      current: courses.filter((c) => !c.code && (c.section ?? "programme") === "programme").sort((a, b) => a.level - b.level || a.order - b.order),
      backups: backups.map((b) => ({ _id: b._id, label: b.label, createdAt: b.createdAt, counts: b.counts })),
      totals: { courses: coded.length, units: units.length },
    };
  },
});

const bookRef = v.object({ book: v.optional(v.string()), ref: v.string() });
const scripture = v.object({ ref: v.string(), pending: v.boolean() });

export const updateUnit = mutation({
  args: {
    unitId: v.id("units"),
    title: v.string(),
    learn: v.string(),
    books: v.array(bookRef),
    scriptures: v.array(scripture),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const unit = await ctx.db.get("units", args.unitId);
    if (!unit) throw new ConvexError({ code: "NOT_FOUND", message: "Lesson not found" });
    const title = args.title.trim();
    if (!title) throw new ConvexError({ code: "BAD_REQUEST", message: "Give the lesson a title" });
    await ctx.db.patch("units", unit._id, { title, learn: args.learn.trim(), books: args.books, scriptures: args.scriptures });
    // Keep the video item's title in step with the lesson title.
    const items = await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", unit.courseId)).take(100);
    for (const item of items.filter((l) => l.unitId === unit._id && l.kind === "video")) {
      await ctx.db.patch("lessons", item._id, { title: `${unit.code} ${title}` });
    }
    return null;
  },
});

export const setBookUrl = mutation({
  args: { bookId: v.id("books"), url: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const url = args.url.trim();
    if (url && !/^https?:\/\//i.test(url)) throw new ConvexError({ code: "BAD_REQUEST", message: "Links must start with http:// or https://" });
    await ctx.db.patch("books", args.bookId, { url: url || undefined });
    return null;
  },
});
