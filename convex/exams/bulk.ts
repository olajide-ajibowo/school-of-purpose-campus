import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery } from "../_generated/server";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { examKindValidator } from "../schema.ts";
import { EXAM_KINDS, kindOfQuestion, type ExamKind } from "../lib/examKinds.ts";
import { gatherMaterial, writeQuestions } from "./generate.ts";
import { insertQuestions, type QuestionInput } from "./staff.ts";

// Bulk writer: builds question banks and closed (unpublished) exams for every new coded course from the books.
// Each course and each phase final runs as its own scheduled job, so one failure never stops the rest.

const questionArg = v.object({
  type: v.union(v.literal("single"), v.literal("multi"), v.literal("truefalse"), v.literal("short"), v.literal("essay")),
  prompt: v.string(),
  options: v.array(v.string()),
  correct: v.array(v.string()),
  marks: v.number(),
});

export const materialFor = internalQuery({
  args: { courseId: v.id("courses"), kind: examKindValidator },
  handler: async (ctx, args) => {
    const course = await ctx.db.get("courses", args.courseId);
    if (!course) return null;
    return { code: course.code ?? "", title: course.title, ...(await gatherMaterial(ctx, course, args.kind)) };
  },
});

// Saves the questions, then sets up a closed exam from this kind's bank in the course.
export const saveAndBuild = internalMutation({
  args: {
    courseId: v.id("courses"),
    kind: examKindValidator,
    authorId: v.id("users"),
    title: v.string(),
    questions: v.array(questionArg),
  },
  handler: async (ctx, args) => {
    const r = await insertQuestions(ctx, args.courseId, args.kind, args.authorId, "ai", args.questions);
    const rule = EXAM_KINDS[args.kind];
    const exams = await ctx.db.query("exams").withIndex("by_course", (q) => q.eq("courseId", args.courseId)).take(100);
    // Questions already in an older exam stay there; the new exam uses fresh ones.
    const used = new Set<string>(exams.flatMap((e) => e.questionIds));
    const bank = (await ctx.db.query("questionBank").withIndex("by_course", (q) => q.eq("courseId", args.courseId)).take(600)).filter(
      (q) => kindOfQuestion(q) === args.kind && !used.has(q._id),
    );
    const exists = exams.some((e) => e.title === args.title);
    let built = false;
    if (!exists && bank.length >= rule.minQuestions) {
      await ctx.db.insert("exams", {
        courseId: args.courseId,
        kind: args.kind,
        groupWork: args.kind === "assignment" ? false : undefined,
        title: args.title,
        instructions:
          args.kind === "assignment"
            ? "Answer each question in your own words and apply it to your life. Your lecturer will mark it."
            : args.kind === "final"
              ? "This final exam covers every course in this phase. Answer every question."
              : "Answer every question. You need 80% to pass.",
        durationMin: rule.defaults.durationMin,
        passMark: rule.defaults.passMark,
        maxAttempts: rule.defaults.maxAttempts,
        shuffleQuestions: true,
        shuffleOptions: args.kind !== "assignment",
        questionIds: bank.slice(0, args.kind === "final" ? 30 : 40).map((q) => q._id),
        // Closed until an admin reviews and opens it.
        published: false,
      });
      built = true;
    }
    return { added: r.added, bank: bank.length, built };
  },
});

async function writeAtLeast(kind: ExamKind, text: string, avoid: string[], min: number): Promise<QuestionInput[]> {
  const out: QuestionInput[] = [];
  // A second pass tops up when some replies are dropped as malformed or duplicated.
  for (let pass = 0; pass < 2 && out.length < min; pass++) {
    try {
      out.push(...(await writeQuestions(kind, text, [...avoid, ...out.map((q) => q.prompt)])));
    } catch (e) {
      console.error(`writeQuestions ${kind} failed`, e);
    }
  }
  return out;
}

export const runCourse = internalAction({
  args: { courseId: v.id("courses"), authorId: v.id("users"), kinds: v.array(examKindValidator) },
  handler: async (ctx, args): Promise<null> => {
    for (const kind of args.kinds) {
      const m = await ctx.runQuery(internal.exams.bulk.materialFor, { courseId: args.courseId, kind });
      if (!m) return null;
      const questions = await writeAtLeast(kind, m.text, m.avoid, kind === "classwork" ? 22 : kind === "final" ? 12 : 3);
      const label = kind === "final" ? `Phase ${m.code.split(".")[0]} Final exam` : `${m.code} ${EXAM_KINDS[kind].label}`;
      const r = await ctx.runMutation(internal.exams.bulk.saveAndBuild, { courseId: args.courseId, kind, authorId: args.authorId, title: label, questions });
      console.log(`${label}: +${r.added} questions, bank ${r.bank}, exam ${r.built ? "created" : "not created"}`);
    }
    return null;
  },
});

// Spreads the jobs a few seconds apart so the AI writer is not flooded.
export const start = internalMutation({
  args: { authorId: v.id("users") },
  handler: async (ctx, args): Promise<{ courses: number; finals: number }> => {
    const p = { courseIds: [] as Id<"courses">[], finalCourseIds: [] as Id<"courses">[] };
    const courses = (await ctx.db.query("courses").take(300)).filter((c) => c.code && c.section !== "archive");
    const finals = new Map<number, Id<"courses">>();
    for (const c of courses.sort((a, b) => a.code!.localeCompare(b.code!))) {
      p.courseIds.push(c._id);
      if (!finals.has(c.level)) finals.set(c.level, c._id);
    }
    p.finalCourseIds = [...finals.values()];
    let delay = 0;
    for (const courseId of p.courseIds) {
      await ctx.scheduler.runAfter(delay, internal.exams.bulk.runCourse, { courseId, authorId: args.authorId, kinds: ["classwork", "assignment"] });
      delay += 4000;
    }
    for (const courseId of p.finalCourseIds) {
      await ctx.scheduler.runAfter(delay, internal.exams.bulk.runCourse, { courseId, authorId: args.authorId, kinds: ["final"] });
      delay += 4000;
    }
    return { courses: p.courseIds.length, finals: p.finalCourseIds.length };
  },
});
