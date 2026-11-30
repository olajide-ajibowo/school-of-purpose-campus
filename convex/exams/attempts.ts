import { ConvexError, v } from "convex/values";
import { attemptsAllowed } from "../lib/examAllowance.ts";
import { internalMutation, mutation, query } from "../_generated/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { getViewer, isStaffRole, requireStaff, requireViewer } from "../lib/auth.ts";
import { notify } from "../lib/notify.ts";
import { recordActivity } from "../lib/push.ts";
import { computeResult, seededShuffle } from "./marking.ts";
import { kindOfExam } from "../lib/examKinds.ts";
import { hasProgrammeAccess } from "../lib/access.ts";
import { isFinalExam, programmeLessons, programmeOfExam, type ProgrammeLessons } from "../lib/programmeCompletion.ts";

const GRACE_MS = 5000;

async function loadQuestions(ctx: QueryCtx | MutationCtx, exam: Doc<"exams">) {
  const qs = await Promise.all(exam.questionIds.map((id) => ctx.db.get("questionBank", id)));
  return qs.flatMap((q) => (q ? [q] : []));
}

async function canTake(ctx: QueryCtx | MutationCtx, user: Doc<"users">, exam: Doc<"exams">): Promise<boolean> {
  if (isStaffRole(user.role)) return true;
  const course = await ctx.db.get("courses", exam.courseId);
  if (!course) return false;
  return await hasProgrammeAccess(ctx, user._id, course.programmeId);
}

// Computes marks and moves the attempt to graded, or to submitted when essays still need a marker.
async function finalize(ctx: MutationCtx, attempt: Doc<"examAttempts">): Promise<void> {
  const exam = await ctx.db.get("exams", attempt.examId);
  if (!exam) return;
  const questions = await loadQuestions(ctx, exam);
  const r = computeResult(questions, attempt.answers, attempt.marks, exam.passMark);
  // A student finishing an exam counts as learning activity (not a later re-mark).
  if (attempt.status === "in_progress") await recordActivity(ctx, attempt.userId);
  if (r.needsManual) {
    await ctx.db.patch("examAttempts", attempt._id, { status: "submitted", marks: r.marks });
    return;
  }
  await ctx.db.patch("examAttempts", attempt._id, { status: "graded", marks: r.marks, score: r.score, passed: r.passed });
  if (attempt.status === "submitted") {
    await notify(ctx, attempt.userId, "reviews", "Exam marked: " + exam.title, "You scored " + r.score + "%.", "/assessments/" + attempt._id);
  }
}

export const available = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const staff = isStaffRole(user.role);
    const exams = await ctx.db.query("exams").withIndex("by_published", (q) => q.eq("published", true)).take(100);
    // Programme completion is shared by every final exam in it, so work it out once.
    const completion = new Map<Id<"programmes">, ProgrammeLessons>();
    const out = [];
    for (const e of exams) {
      if (!(await canTake(ctx, user, e))) continue;
      const attempts = await ctx.db.query("examAttempts").withIndex("by_user_and_exam", (q) => q.eq("userId", user._id).eq("examId", e._id)).take(20);
      const course = await ctx.db.get("courses", e.courseId);
      let lessons: ProgrammeLessons | null = null;
      let programmeTitle = "";
      if (isFinalExam(e) && course) {
        lessons = completion.get(course.programmeId) ?? (await programmeLessons(ctx, user._id, course.programmeId));
        completion.set(course.programmeId, lessons);
        programmeTitle = (await ctx.db.get("programmes", course.programmeId))?.title ?? "";
      }
      out.push({
        _id: e._id,
        courseId: e.courseId,
        kind: kindOfExam(e),
        groupWork: e.groupWork === true,
        title: e.title,
        courseTitle: course?.title ?? "",
        courseLevel: course?.level ?? 0,
        programmeTitle,
        // Final exams open only once every lesson in the programme is done. Staff can always preview.
        unlocked: lessons === null || staff || lessons.complete,
        lessonsDone: lessons?.done ?? null,
        lessonsTotal: lessons?.total ?? null,
        instructions: e.instructions,
        durationMin: e.durationMin,
        passMark: e.passMark,
        maxAttempts: await attemptsAllowed(ctx, user._id, e),
        questionCount: e.questionIds.length,
        attempts: attempts.map((a) => ({ _id: a._id, status: a.status, score: a.score ?? null, passed: a.passed ?? null })),
      });
    }
    return out;
  },
});

export const start = mutation({
  args: { examId: v.id("exams") },
  handler: async (ctx, args): Promise<Id<"examAttempts">> => {
    const user = await requireViewer(ctx);
    const exam = await ctx.db.get("exams", args.examId);
    if (!exam || !exam.published) throw new ConvexError({ code: "NOT_FOUND", message: "Exam not available" });
    if (!(await canTake(ctx, user, exam))) throw new ConvexError({ code: "FORBIDDEN", message: "Enrol in this course to take the exam" });
    if (isFinalExam(exam) && !isStaffRole(user.role)) {
      const programmeId = await programmeOfExam(ctx, exam);
      const lessons = programmeId ? await programmeLessons(ctx, user._id, programmeId) : null;
      if (!lessons?.complete) {
        throw new ConvexError({ code: "FORBIDDEN", message: `Finish every lesson in the programme first (${lessons?.done ?? 0} of ${lessons?.total ?? 0} done)` });
      }
    }
    const attempts = await ctx.db.query("examAttempts").withIndex("by_user_and_exam", (q) => q.eq("userId", user._id).eq("examId", exam._id)).take(20);
    const open = attempts.find((a) => a.status === "in_progress");
    if (open) return open._id;
    if (attempts.length >= (await attemptsAllowed(ctx, user._id, exam))) throw new ConvexError({ code: "CONFLICT", message: "You have used all your attempts" });
    const now = Date.now();
    const deadline = exam.durationMin > 0 ? new Date(now + exam.durationMin * 60000).toISOString() : undefined;
    const id = await ctx.db.insert("examAttempts", {
      examId: exam._id,
      userId: user._id,
      startedAt: new Date(now).toISOString(),
      deadline,
      seed: Math.floor(Math.random() * 2_000_000_000),
      answers: {},
      status: "in_progress",
      marks: {},
    });
    // Auto-submit if the student walks away; the timer is enforced here, not in the browser.
    if (deadline) await ctx.scheduler.runAt(new Date(deadline).getTime() + GRACE_MS, internal.exams.attempts.expire, { attemptId: id });
    return id;
  },
});

export const expire = internalMutation({
  args: { attemptId: v.id("examAttempts") },
  handler: async (ctx, args) => {
    const attempt = await ctx.db.get("examAttempts", args.attemptId);
    if (attempt && attempt.status === "in_progress") await finalize(ctx, attempt);
    return null;
  },
});

export const get = query({
  args: { attemptId: v.id("examAttempts") },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const attempt = await ctx.db.get("examAttempts", args.attemptId);
    if (!attempt || (attempt.userId !== user._id && !isStaffRole(user.role))) return null;
    const exam = await ctx.db.get("exams", attempt.examId);
    if (!exam) return null;
    const questions = await loadQuestions(ctx, exam);
    const shuffled = exam.shuffleQuestions ? seededShuffle(questions, attempt.seed) : questions;
    const first = shuffled.filter((q) => q._id === exam.pinnedFirst);
    const last = shuffled.filter((q) => q._id === exam.pinnedLast && q._id !== exam.pinnedFirst);
    const ordered = [...first, ...shuffled.filter((q) => q._id !== exam.pinnedFirst && q._id !== exam.pinnedLast), ...last];
    const finished = attempt.status !== "in_progress";
    return {
      attempt: { _id: attempt._id, status: attempt.status, deadline: attempt.deadline ?? null, score: attempt.score ?? null, passed: attempt.passed ?? null, feedback: attempt.feedback ?? null },
      exam: { title: exam.title, instructions: exam.instructions, passMark: exam.passMark, kind: kindOfExam(exam), groupWork: exam.groupWork === true },
      answers: attempt.answers,
      // The answer key (correct) is deliberately never included.
      questions: ordered.map((q, qi) => {
        const opts = q.options.map((text, idx) => ({ idx: String(idx), text }));
        return {
          _id: q._id,
          type: q.type,
          prompt: q.prompt,
          marks: q.marks,
          options: exam.shuffleOptions && q.type !== "truefalse" ? seededShuffle(opts, attempt.seed + qi + 1) : opts,
          awarded: finished && attempt.status === "graded" ? (attempt.marks[q._id] ?? null) : null,
        };
      }),
    };
  },
});

export const save = mutation({
  args: { attemptId: v.id("examAttempts"), questionId: v.id("questionBank"), value: v.array(v.string()) },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const attempt = await ctx.db.get("examAttempts", args.attemptId);
    if (!attempt || attempt.userId !== user._id) throw new ConvexError({ code: "FORBIDDEN", message: "Not your attempt" });
    if (attempt.status !== "in_progress") throw new ConvexError({ code: "CONFLICT", message: "This attempt is already submitted" });
    if (attempt.deadline && Date.now() > new Date(attempt.deadline).getTime() + GRACE_MS) {
      throw new ConvexError({ code: "CONFLICT", message: "Time is up" });
    }
    const exam = await ctx.db.get("exams", attempt.examId);
    if (!exam || !exam.questionIds.includes(args.questionId)) throw new ConvexError({ code: "BAD_REQUEST", message: "Unknown question" });
    if (args.value.length > 20 || args.value.some((x) => x.length > 8000)) throw new ConvexError({ code: "BAD_REQUEST", message: "Answer too long" });
    await ctx.db.patch("examAttempts", attempt._id, { answers: { ...attempt.answers, [args.questionId]: args.value } });
    return null;
  },
});

export const submit = mutation({
  args: { attemptId: v.id("examAttempts") },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const attempt = await ctx.db.get("examAttempts", args.attemptId);
    if (!attempt || attempt.userId !== user._id) throw new ConvexError({ code: "FORBIDDEN", message: "Not your attempt" });
    if (attempt.status === "in_progress") await finalize(ctx, attempt);
    return null;
  },
});

export const awaitingMarking = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const rows = await ctx.db.query("examAttempts").withIndex("by_status", (q) => q.eq("status", "submitted")).take(50);
    const out = [];
    for (const a of rows) {
      const exam = await ctx.db.get("exams", a.examId);
      if (!exam) continue;
      const student = await ctx.db.get("users", a.userId);
      const questions = (await loadQuestions(ctx, exam)).filter((q) => q.type === "essay" && a.marks[q._id] === undefined && a.answers[q._id]?.[0]?.trim());
      out.push({
        attemptId: a._id,
        examTitle: exam.title,
        student: student?.name ?? "Student",
        essays: questions.map((q) => ({ questionId: q._id, prompt: q.prompt, max: q.marks, answer: a.answers[q._id]?.[0] ?? "" })),
      });
    }
    return out;
  },
});

export const markEssay = mutation({
  args: { attemptId: v.id("examAttempts"), questionId: v.id("questionBank"), marks: v.number(), feedback: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const attempt = await ctx.db.get("examAttempts", args.attemptId);
    const q = await ctx.db.get("questionBank", args.questionId);
    if (!attempt || !q || q.type !== "essay" || attempt.status !== "submitted") throw new ConvexError({ code: "BAD_REQUEST", message: "Nothing to mark here" });
    if (!(args.marks >= 0 && args.marks <= q.marks)) throw new ConvexError({ code: "BAD_REQUEST", message: "Marks must be between 0 and " + q.marks });
    const updated = { ...attempt, marks: { ...attempt.marks, [q._id]: args.marks }, feedback: args.feedback?.trim() || attempt.feedback };
    await ctx.db.patch("examAttempts", attempt._id, { marks: updated.marks, feedback: updated.feedback });
    await finalize(ctx, updated);
    return null;
  },
});
