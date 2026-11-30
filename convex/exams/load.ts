// One-off loader for the approved question sets in content/exams (Nov 2026).
// Run by .github/workflows/load-exams.yml: retire, then one loadSet per file, then publish.
import { v } from "convex/values";
import { internalMutation, type MutationCtx } from "../_generated/server.js";
import type { Doc, Id } from "../_generated/dataModel.js";
import { examKindValidator } from "../schema.ts";
import { EXAM_KINDS } from "../lib/examKinds.ts";

const TAG = "[2026 set]";

const questionArg = v.object({
  lesson: v.string(),
  type: v.union(v.literal("single"), v.literal("multi"), v.literal("truefalse"), v.literal("short"), v.literal("essay")),
  prompt: v.string(),
  options: v.array(v.string()),
  correct: v.array(v.string()),
  marks: v.number(),
  pinFirst: v.optional(v.boolean()),
  pinLast: v.optional(v.boolean()),
});

async function liveCourses(ctx: MutationCtx) {
  return (await ctx.db.query("courses").take(300)).filter((c) => c.code && c.section !== "archive");
}

async function author(ctx: MutationCtx): Promise<Id<"users">> {
  const users = await ctx.db.query("users").take(2000);
  const u = users.find((x) => x.role === "owner") ?? users.find((x) => x.role === "admin");
  if (!u) throw new Error("No admin user found");
  return u._id;
}

const isNew = (e: Doc<"exams">) => e.title.endsWith(TAG);

// Closes every older exam. Attempts and marks are kept. Never-attempted unpublished drafts are removed.
export const retireOld = internalMutation({
  args: {},
  handler: async (ctx) => {
    const exams = await ctx.db.query("exams").take(1000);
    const report = { closed: [] as string[], draftsRemoved: 0, withAttempts: [] as string[] };
    for (const e of exams) {
      if (isNew(e)) continue;
      const attempts = await ctx.db.query("examAttempts").withIndex("by_exam", (q) => q.eq("examId", e._id)).take(1000);
      if (attempts.length) report.withAttempts.push(`${e.title}: ${attempts.length}`);
      if (!e.published && attempts.length === 0) {
        await ctx.db.delete("exams", e._id);
        report.draftsRemoved++;
      } else if (e.published) {
        await ctx.db.patch("exams", e._id, { published: false });
        report.closed.push(e.title);
      }
    }
    return report;
  },
});

// Adds one course's (or one phase's) questions and builds its exam, closed. Safe to run twice.
export const loadSet = internalMutation({
  args: {
    code: v.optional(v.string()),
    phase: v.optional(v.number()),
    kind: examKindValidator,
    questions: v.array(questionArg),
  },
  handler: async (ctx, args) => {
    const courses = await liveCourses(ctx);
    const course =
      args.phase !== undefined
        ? courses.filter((c) => c.code!.startsWith(`${args.phase}.`)).sort((a, b) => a.code!.localeCompare(b.code!))[0]
        : courses.find((c) => c.code === args.code);
    if (!course) throw new Error(`No course for ${args.code ?? `phase ${args.phase}`}`);
    const title = `${args.phase !== undefined ? `Phase ${args.phase} Final exam` : `${course.code} ${EXAM_KINDS[args.kind].label}`} ${TAG}`;
    const existing = (await ctx.db.query("exams").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(200)).find((e) => e.title === title);
    if (existing) return { title, skipped: true, questions: existing.questionIds.length };

    const authorId = await author(ctx);
    const ids: Id<"questionBank">[] = [];
    let pinned: Id<"questionBank"> | undefined;
    let last: Id<"questionBank"> | undefined;
    for (const q of args.questions) {
      const id = await ctx.db.insert("questionBank", {
        courseId: course._id,
        type: q.type,
        prompt: q.prompt,
        options: q.options,
        correct: q.correct,
        marks: q.marks,
        authorId,
        bucket: args.kind,
        origin: "lecturer",
      });
      ids.push(id);
      if (q.pinFirst) pinned = id;
      if (q.pinLast) last = id;
    }
    const rule = EXAM_KINDS[args.kind];
    await ctx.db.insert("exams", {
      courseId: course._id,
      kind: args.kind,
      groupWork: args.kind === "assignment" ? false : undefined,
      title,
      instructions:
        args.kind === "assignment"
          ? "Answer each question in your own words and apply it to your life. Share only what you are comfortable sharing. Your lecturer will mark it."
          : args.kind === "final"
            ? `This final exam covers every course in Phase ${args.phase}. Answer every question. Written answers are marked by your lecturer.`
            : `Answer every question. You need ${rule.defaults.passMark}% to pass.`,
      durationMin: rule.defaults.durationMin,
      passMark: rule.defaults.passMark,
      maxAttempts: rule.defaults.maxAttempts,
      shuffleQuestions: args.kind !== "assignment",
      shuffleOptions: args.kind !== "assignment",
      questionIds: ids,
      pinnedFirst: pinned,
      pinnedLast: last,
      published: false,
    });
    return { title, skipped: false, questions: ids.length };
  },
});

// Opens the new exams and drops the tag from their titles.
export const publishNew = internalMutation({
  args: {},
  handler: async (ctx) => {
    const exams = (await ctx.db.query("exams").take(1000)).filter(isNew);
    for (const e of exams) await ctx.db.patch("exams", e._id, { published: true, title: e.title.replace(` ${TAG}`, "") });
    return { published: exams.length };
  },
});

// Closes every exam. Lecturers and admins open each one when its class or exam time comes.
export const closeAll = internalMutation({
  args: {},
  handler: async (ctx) => {
    const exams = await ctx.db.query("exams").withIndex("by_published", (q) => q.eq("published", true)).take(1000);
    for (const e of exams) await ctx.db.patch("exams", e._id, { published: false });
    return { closed: exams.length };
  },
});

// Marks every exam made before the 2026 set as replaced, so students do not see them as "coming".
export const markRetired = internalMutation({
  args: { before: v.number() },
  handler: async (ctx, args) => {
    const old = (await ctx.db.query("exams").take(1000)).filter((e) => e._creationTime < args.before && !e.published);
    for (const e of old) await ctx.db.patch("exams", e._id, { retired: true });
    return { retired: old.length };
  },
});
