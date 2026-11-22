import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { getViewer, isStaffRole, requireStaff, requireViewer } from "../lib/auth.ts";
import { recordActivity } from "../lib/push.ts";
import { hasProgrammeAccess } from "../lib/access.ts";

// Quizzes and assignments belong to a course, so they follow its programme's access.
async function requireCourseAccess(ctx: MutationCtx, user: Doc<"users">, assessment: Doc<"assessments">) {
  if (isStaffRole(user.role)) return;
  const course = await ctx.db.get("courses", assessment.courseId);
  if (!course || !(await hasProgrammeAccess(ctx, user._id, course.programmeId))) {
    throw new ConvexError({ code: "FORBIDDEN", message: "This course is not open to you yet." });
  }
}

export const listForCourse = query({
  args: { courseId: v.id("courses") },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const assessments = await ctx.db
      .query("assessments")
      .withIndex("by_course", (q) => q.eq("courseId", args.courseId))
      .take(50);
    const mine = await ctx.db
      .query("submissions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(200);
    return assessments.map((a) => {
      const submissions = mine.filter((s) => s.assessmentId === a._id);
      const passed = submissions.some((s) => s.passed === true);
      // Never send correct answers to the browser.
      const questions = a.questions?.map((q) => ({
        prompt: q.prompt,
        options: q.options,
      }));
      return {
        _id: a._id,
        title: a.title,
        kind: a.kind,
        instructions: a.instructions,
        passMark: a.passMark,
        questions,
        latest: submissions[0] ?? null,
        passed,
      };
    });
  },
});

export const submitQuiz = mutation({
  args: { assessmentId: v.id("assessments"), answers: v.array(v.number()) },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const assessment = await ctx.db.get("assessments", args.assessmentId);
    if (!assessment || assessment.kind !== "quiz" || !assessment.questions) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Not a quiz" });
    }
    await requireCourseAccess(ctx, user, assessment);
    const total = assessment.questions.length;
    const correct = assessment.questions.filter(
      (q, i) => args.answers[i] === q.correctIndex,
    ).length;
    const score = Math.round((correct / total) * 100);
    await ctx.db.insert("submissions", {
      assessmentId: args.assessmentId,
      userId: user._id,
      answers: args.answers,
      status: "graded",
      score,
      passed: score >= assessment.passMark,
      submittedAt: new Date().toISOString(),
    });
    await recordActivity(ctx, user._id);
    return { score, passed: score >= assessment.passMark };
  },
});

export const submitWork = mutation({
  args: { assessmentId: v.id("assessments"), text: v.string() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const assessment = await ctx.db.get("assessments", args.assessmentId);
    if (!assessment || assessment.kind === "quiz") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Not an assignment" });
    }
    await requireCourseAccess(ctx, user, assessment);
    if (args.text.trim().length < 10) {
      throw new ConvexError({
        code: "BAD_REQUEST",
        message: "Please write a little more before submitting",
      });
    }
    const id = await ctx.db.insert("submissions", {
      assessmentId: args.assessmentId,
      userId: user._id,
      text: args.text,
      status: "submitted",
      submittedAt: new Date().toISOString(),
    });
    await recordActivity(ctx, user._id);
    return id;
  },
});

export const pending = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const rows = await ctx.db
      .query("submissions")
      .withIndex("by_status", (q) => q.eq("status", "submitted"))
      .take(100);
    return await Promise.all(
      rows.map(async (submission) => {
        const assessment = await ctx.db.get("assessments", submission.assessmentId);
        const student = await ctx.db.get("users", submission.userId);
        return { submission, assessment, student };
      }),
    );
  },
});

export const grade = mutation({
  args: {
    submissionId: v.id("submissions"),
    score: v.number(),
    feedback: v.string(),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const submission = await ctx.db.get("submissions", args.submissionId);
    if (!submission) {
      throw new ConvexError({ code: "NOT_FOUND", message: "Not found" });
    }
    const assessment = await ctx.db.get("assessments", submission.assessmentId);
    const score = Math.max(0, Math.min(100, args.score));
    await ctx.db.patch("submissions", args.submissionId, {
      status: "graded",
      score,
      passed: score >= (assessment?.passMark ?? 50),
      feedback: args.feedback,
    });
    return null;
  },
});

export const myResults = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const rows = await ctx.db
      .query("submissions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(100);
    return await Promise.all(
      rows.map(async (submission) => ({
        submission,
        assessment: await ctx.db.get("assessments", submission.assessmentId),
      })),
    );
  },
});
