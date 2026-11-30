import { ConvexError, v } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import { internalMutation, mutation, query } from "../_generated/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { requireAdmin, requireStaff } from "../lib/auth.ts";
import { examKindValidator } from "../schema.ts";
import { EXAM_KINDS, citesSource, cleanPrompt, kindOfExam, kindOfQuestion, normalizePrompt, type ExamKind } from "../lib/examKinds.ts";

const typeValidator = v.union(v.literal("single"), v.literal("multi"), v.literal("truefalse"), v.literal("short"), v.literal("essay"));
type QType = Doc<"questionBank">["type"];
export type QuestionInput = { type: QType; prompt: string; options: string[]; correct: string[]; marks: number };

// Checks a question and returns the fields to store, or an error message for the person writing it.
export function prepareQuestion(kind: ExamKind, q: QuestionInput): { ok: true; value: QuestionInput } | { ok: false; error: string } {
  const prompt = cleanPrompt(q.prompt);
  if (!prompt) return { ok: false, error: "Write the question" };
  if (prompt.length > 4000) return { ok: false, error: "The question is too long" };
  if (citesSource(prompt) || q.options.some(citesSource)) {
    return { ok: false, error: "Ask the question directly. Do not mention a book, author, chapter or lesson number." };
  }
  if (!EXAM_KINDS[kind].types.includes(q.type)) {
    return { ok: false, error: kind === "assignment" ? "Assignments use essay questions" : "Class work is auto-marked, so essays are not allowed" };
  }
  if (!(q.marks > 0 && q.marks <= 100)) return { ok: false, error: "Marks must be between 1 and 100" };
  const options = q.type === "truefalse" ? ["True", "False"] : q.options.map((o) => o.trim()).filter(Boolean);
  const correct = q.correct.map((c) => c.trim()).filter(Boolean);
  const isChoice = q.type === "single" || q.type === "multi" || q.type === "truefalse";
  if (q.type === "single" && options.length < 2) return { ok: false, error: "Add at least 2 options" };
  if ((q.type === "single" || q.type === "truefalse") && correct.length !== 1) return { ok: false, error: "Choose the one correct answer" };
  if (q.type === "multi" && (options.length < 2 || correct.length < 1)) return { ok: false, error: "Add options and mark the correct ones" };
  if (q.type === "short" && correct.length < 1) return { ok: false, error: "Add at least one accepted answer" };
  if (isChoice && correct.some((c) => !(Number.isInteger(Number(c)) && Number(c) >= 0 && Number(c) < options.length))) {
    return { ok: false, error: "Invalid correct answer" };
  }
  return {
    ok: true,
    value: {
      type: q.type,
      prompt,
      options: isChoice ? options : [],
      correct: q.type === "essay" ? [] : [...new Set(correct)],
      marks: q.marks,
    },
  };
}

async function programmeCourses(ctx: QueryCtx | MutationCtx, programmeId: Id<"programmes">) {
  return await ctx.db.query("courses").withIndex("by_programme", (q) => q.eq("programmeId", programmeId)).take(100);
}

// Every prompt already in this course, so the three kinds never share the same question.
async function existingPrompts(ctx: QueryCtx | MutationCtx, courseId: Id<"courses">) {
  const rows = await ctx.db.query("questionBank").withIndex("by_course", (q) => q.eq("courseId", courseId)).take(600);
  return new Set(rows.map((r) => normalizePrompt(r.prompt)));
}

export async function insertQuestions(
  ctx: MutationCtx,
  courseId: Id<"courses">,
  kind: ExamKind,
  authorId: Id<"users">,
  origin: "lecturer" | "ai",
  questions: QuestionInput[],
): Promise<{ added: number; skipped: number; firstError: string | null }> {
  const seen = await existingPrompts(ctx, courseId);
  let added = 0;
  let firstError: string | null = null;
  for (const q of questions) {
    const r = prepareQuestion(kind, q);
    if (!r.ok) {
      firstError ??= r.error;
      continue;
    }
    const key = normalizePrompt(r.value.prompt);
    if (seen.has(key)) {
      firstError ??= "This question is already in the course. Word it differently.";
      continue;
    }
    seen.add(key);
    await ctx.db.insert("questionBank", { courseId, ...r.value, authorId, bucket: kind, origin });
    added++;
  }
  return { added, skipped: questions.length - added, firstError };
}

export const courses = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const rows = await ctx.db.query("courses").take(200);
    return rows.sort((a, b) => a.level - b.level || a.order - b.order);
  },
});

// Class work and assignments are per course. Final exam questions are shown for the whole programme.
export const bank = query({
  args: { courseId: v.id("courses"), kind: examKindValidator },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const course = await ctx.db.get("courses", args.courseId);
    if (!course) return [];
    const scope = args.kind === "final" ? await programmeCourses(ctx, course.programmeId) : [course];
    const out = [];
    for (const c of scope) {
      const rows = await ctx.db.query("questionBank").withIndex("by_course", (q) => q.eq("courseId", c._id)).take(300);
      for (const r of rows) {
        if (kindOfQuestion(r) === args.kind) out.push({ ...r, courseTitle: c.title });
      }
    }
    return out;
  },
});

export const addQuestion = mutation({
  args: {
    courseId: v.id("courses"),
    kind: examKindValidator,
    type: typeValidator,
    prompt: v.string(),
    options: v.array(v.string()),
    correct: v.array(v.string()),
    marks: v.number(),
  },
  handler: async (ctx, args) => {
    const me = await requireStaff(ctx);
    if (!(await ctx.db.get("courses", args.courseId))) throw new ConvexError({ code: "NOT_FOUND", message: "Course not found" });
    const { courseId, kind, ...q } = args;
    const r = await insertQuestions(ctx, courseId, kind, me._id, "lecturer", [q]);
    if (r.added === 0) throw new ConvexError({ code: "BAD_REQUEST", message: r.firstError ?? "Could not add the question" });
    return null;
  },
});

export const saveGenerated = internalMutation({
  args: {
    courseId: v.id("courses"),
    kind: examKindValidator,
    authorId: v.id("users"),
    questions: v.array(v.object({ type: typeValidator, prompt: v.string(), options: v.array(v.string()), correct: v.array(v.string()), marks: v.number() })),
  },
  handler: async (ctx, args) => {
    return await insertQuestions(ctx, args.courseId, args.kind, args.authorId, "ai", args.questions);
  },
});

async function examsUsing(ctx: QueryCtx | MutationCtx, q: Doc<"questionBank">) {
  const course = await ctx.db.get("courses", q.courseId);
  // Final exams can draw on any course in the programme, so check them all.
  const scope = course ? await programmeCourses(ctx, course.programmeId) : [];
  for (const c of scope) {
    const exams = await ctx.db.query("exams").withIndex("by_course", (x) => x.eq("courseId", c._id)).take(100);
    if (exams.some((e) => e.questionIds.includes(q._id))) return true;
  }
  return false;
}

export const removeQuestion = mutation({
  args: { questionId: v.id("questionBank") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const q = await ctx.db.get("questionBank", args.questionId);
    if (!q) return null;
    if (await examsUsing(ctx, q)) {
      throw new ConvexError({ code: "CONFLICT", message: "This question is used in an exam. Delete that exam first." });
    }
    await ctx.db.delete("questionBank", q._id);
    return null;
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const exams = await ctx.db.query("exams").order("desc").take(100);
    return await Promise.all(
      exams.map(async (e) => {
        const course = await ctx.db.get("courses", e.courseId);
        const programme = course ? await ctx.db.get("programmes", course.programmeId) : null;
        const attempt = await ctx.db.query("examAttempts").withIndex("by_exam", (q) => q.eq("examId", e._id)).first();
        return { ...e, kind: kindOfExam(e), course, programmeTitle: programme?.title ?? "", hasAttempts: attempt !== null };
      }),
    );
  },
});

export const create = mutation({
  args: {
    courseId: v.id("courses"),
    kind: examKindValidator,
    groupWork: v.optional(v.boolean()),
    title: v.string(),
    instructions: v.string(),
    durationMin: v.number(),
    passMark: v.number(),
    maxAttempts: v.number(),
    shuffleQuestions: v.boolean(),
    shuffleOptions: v.boolean(),
    questionIds: v.array(v.id("questionBank")),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const bad = (message: string) => new ConvexError({ code: "BAD_REQUEST", message });
    const rule = EXAM_KINDS[args.kind];
    const course = await ctx.db.get("courses", args.courseId);
    if (!course) throw new ConvexError({ code: "NOT_FOUND", message: "Course not found" });
    if (!args.title.trim()) throw bad("Give it a title");
    const ids = [...new Set(args.questionIds)];
    if (ids.length < rule.minQuestions) throw bad(`${rule.label} needs at least ${rule.minQuestions} question${rule.minQuestions === 1 ? "" : "s"}`);
    if (ids.length > 100) throw bad("Choose at most 100 questions");
    if (!(args.passMark >= 0 && args.passMark <= 100)) throw bad("Pass mark must be 0 to 100");
    if (!(args.maxAttempts >= 1 && args.maxAttempts <= 10)) throw bad("Attempts must be 1 to 10");
    if (!(args.durationMin >= 0 && args.durationMin <= 600)) throw bad("Time must be 0 to 600 minutes (0 means no time limit)");
    const allowed = args.kind === "final" ? new Set<string>((await programmeCourses(ctx, course.programmeId)).map((c) => c._id)) : new Set<string>([course._id]);
    for (const id of ids) {
      const q = await ctx.db.get("questionBank", id);
      if (!q || !allowed.has(q.courseId) || kindOfQuestion(q) !== args.kind) throw bad(`Only ${rule.label.toLowerCase()} questions from this ${args.kind === "final" ? "programme" : "course"} can be used`);
    }
    // New exams always start closed. Only an admin opens them to students.
    await ctx.db.insert("exams", {
      courseId: course._id,
      kind: args.kind,
      groupWork: args.kind === "assignment" ? args.groupWork === true : undefined,
      title: args.title.trim().slice(0, 150),
      instructions: args.instructions.trim().slice(0, 4000),
      durationMin: args.durationMin,
      passMark: args.passMark,
      maxAttempts: args.maxAttempts,
      shuffleQuestions: args.shuffleQuestions,
      shuffleOptions: args.shuffleOptions,
      questionIds: ids,
      published: false,
    });
    return null;
  },
});

// Lecturers and admins open an exam when its time comes: class work and assignments during or after
// the class, finals at exam time. Closed exams are hidden from students.
export const setPublished = mutation({
  args: { examId: v.id("exams"), published: v.boolean() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const exam = await ctx.db.get("exams", args.examId);
    if (!exam) throw new ConvexError({ code: "NOT_FOUND", message: "Exam not found" });
    await ctx.db.patch("exams", exam._id, { published: args.published });
    return null;
  },
});

export const remove = mutation({
  args: { examId: v.id("exams") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const attempt = await ctx.db.query("examAttempts").withIndex("by_exam", (q) => q.eq("examId", args.examId)).first();
    if (attempt) throw new ConvexError({ code: "CONFLICT", message: "Students have already taken this. Close it instead of deleting." });
    await ctx.db.delete("exams", args.examId);
    return null;
  },
});

export const report = query({
  args: { examId: v.id("exams") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const exam = await ctx.db.get("exams", args.examId);
    if (!exam) return null;
    const attempts = await ctx.db.query("examAttempts").withIndex("by_exam", (q) => q.eq("examId", args.examId)).take(500);
    const done = attempts.filter((a) => a.status === "graded");
    const questions = await Promise.all(exam.questionIds.map((id) => ctx.db.get("questionBank", id)));
    const perQuestion = questions.flatMap((q) => {
      if (!q) return [];
      const withMark = done.filter((a) => a.marks[q._id] !== undefined);
      const right = withMark.filter((a) => a.marks[q._id] >= q.marks).length;
      return [{ id: q._id, prompt: q.prompt, answered: withMark.length, fullMarks: right }];
    });
    const students = await Promise.all(
      done.map(async (a) => ({ attemptId: a._id, name: (await ctx.db.get("users", a.userId))?.name ?? "Student", score: a.score ?? 0, passed: a.passed === true })),
    );
    return {
      title: exam.title,
      started: attempts.length,
      inProgress: attempts.filter((a) => a.status === "in_progress").length,
      awaitingMarking: attempts.filter((a) => a.status === "submitted").length,
      graded: done.length,
      average: done.length ? Math.round(done.reduce((t, a) => t + (a.score ?? 0), 0) / done.length) : null,
      passRate: done.length ? Math.round((done.filter((a) => a.passed).length / done.length) * 100) : null,
      perQuestion,
      students,
    };
  },
});
