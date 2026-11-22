import { ConvexError } from "convex/values";
import { internalMutation } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { takeBackup } from "./structure.ts";

// Stage 2 mapping, approved by the school: old course title -> new course codes (first code is the main home).
export const COURSE_MAP: { match: RegExp; to: string[] }[] = [
  { match: /^Purpose Foundations/i, to: ["1.2"] },
  { match: /^Look Up/i, to: ["1.3"] },
  { match: /^Studying the Bible/i, to: ["1.4"] },
  { match: /^Look Within/i, to: ["2.1", "2.2"] },
  { match: /^Talents/i, to: ["2.3"] },
  { match: /^Destiny Warnings/i, to: ["2.5", "4.3"] },
  { match: /^Re-Engineering/i, to: ["3.3"] },
  { match: /^Tribe/i, to: ["2.4", "2.1", "4.2"] },
  { match: /^Look Around You/i, to: ["4.1", "4.3"] },
  { match: /^Capstone/i, to: ["4.4"] },
];

type Report = {
  backupId: Id<"curriculumBackups">;
  archived: string[];
  examsMoved: number;
  questionsMoved: number;
  progressBefore: number;
  progressAdded: number;
  published: number;
};

export const moveExisting = internalMutation({
  args: {},
  handler: async (ctx): Promise<Report> => {
    const courses = await ctx.db.query("courses").take(300);
    const byCode = new Map(courses.filter((c) => c.code).map((c) => [c.code!, c]));
    if (byCode.size !== 18) throw new ConvexError({ code: "BAD_REQUEST", message: "The 18 new courses are missing" });
    const old = courses.filter((c) => !c.code && c.section === "programme");
    if (old.length === 0) throw new ConvexError({ code: "CONFLICT", message: "The old courses were already moved" });

    const backupId = await takeBackup(ctx, "Before moving the existing lessons (Stage 2)");
    const progress = await ctx.db.query("lessonProgress").take(5000);
    const report: Report = { backupId, archived: [], examsMoved: 0, questionsMoved: 0, progressBefore: progress.length, progressAdded: 0, published: 0 };

    // Items of each new course in study order, so an old lesson n lands on the new lesson n.
    const itemsOf = async (courseId: Id<"courses">) =>
      (await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", courseId)).take(100)).sort((a, b) => a.order - b.order);

    for (const course of old) {
      const rule = COURSE_MAP.find((r) => r.match.test(course.title));
      if (!rule) continue;
      const home = byCode.get(rule.to[0]!)!;

      for (const exam of await ctx.db.query("exams").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(100)) {
        await ctx.db.patch("exams", exam._id, { courseId: home._id });
        report.examsMoved++;
      }
      for (const q of await ctx.db.query("questionBank").withIndex("by_course", (x) => x.eq("courseId", course._id)).take(1000)) {
        await ctx.db.patch("questionBank", q._id, { courseId: home._id });
        report.questionsMoved++;
      }

      // Completions are copied, never removed: the old row stays with the archived lesson.
      const oldLessons = (await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(100)).sort((a, b) => a.order - b.order);
      const target: Doc<"lessons">[] = await itemsOf(home._id);
      for (const row of progress.filter((p) => p.courseId === course._id)) {
        const index = oldLessons.findIndex((l) => l._id === row.lessonId);
        const dest = target[Math.min(Math.max(index, 0), target.length - 1)];
        if (!dest) continue;
        const exists = await ctx.db
          .query("lessonProgress")
          .withIndex("by_user_and_lesson", (q) => q.eq("userId", row.userId).eq("lessonId", dest._id))
          .unique();
        if (!exists) {
          await ctx.db.insert("lessonProgress", { userId: row.userId, lessonId: dest._id, courseId: home._id });
          report.progressAdded++;
        }
      }

      await ctx.db.patch("courses", course._id, { section: "archive" });
      report.archived.push(`${course.title} -> ${rule.to.join(", ")}`);
    }

    // Publish the new structure so students see the 18 courses straight away. Empty items show "being prepared".
    for (const course of byCode.values()) {
      await ctx.db.patch("courses", course._id, { draft: false, order: Number(course.code!.split(".")[1]) });
      for (const unit of await ctx.db.query("units").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(50)) {
        await ctx.db.patch("units", unit._id, { status: "published" });
      }
      for (const item of await itemsOf(course._id)) {
        await ctx.db.patch("lessons", item._id, { draft: false });
      }
      report.published++;
    }
    return report;
  },
});
