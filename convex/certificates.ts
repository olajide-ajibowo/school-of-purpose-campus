import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { getViewer, requireAdmin, requireViewer } from "./lib/auth.ts";
import { liveCourses, liveLessons } from "./lib/visibility.ts";
import { isFinalExam } from "./lib/programmeCompletion.ts";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeCode(): string {
  let out = "SOP-";
  for (let i = 0; i < 8; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

async function issue(
  ctx: MutationCtx,
  user: Doc<"users">,
  programmeId: Id<"programmes">,
): Promise<string> {
  const programme = await ctx.db.get("programmes", programmeId);
  if (!programme) {
    throw new ConvexError({ code: "NOT_FOUND", message: "Programme not found" });
  }
  const existing = await ctx.db
    .query("certificates")
    .withIndex("by_user", (q) => q.eq("userId", user._id))
    .take(20);
  const dup = existing.find((c) => c.programmeId === programmeId && !c.kind);
  if (dup) return dup.code;
  const code = makeCode();
  await ctx.db.insert("certificates", {
    userId: user._id,
    programmeId,
    code,
    studentName: user.name ?? user.email ?? "Student",
    programmeTitle: programme.title,
    issuedAt: new Date().toISOString(),
  });
  return code;
}

// Eligible when every lesson is complete and every assessment is passed.
async function isEligible(
  ctx: MutationCtx,
  userId: Id<"users">,
  programmeId: Id<"programmes">,
): Promise<boolean> {
  const courses = await liveCourses(ctx, programmeId);
  const progress = await ctx.db
    .query("lessonProgress")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .take(1000);
  const done = new Set(progress.map((p) => p.lessonId));
  const subs = await ctx.db
    .query("submissions")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .take(1000);
  const passed = new Set(subs.filter((s) => s.passed).map((s) => s.assessmentId));
  let lessonCount = 0;
  for (const course of courses) {
    const lessons = await liveLessons(ctx, course._id);
    lessonCount += lessons.length;
    if (lessons.some((l) => !done.has(l._id))) return false;
    const assessments = await ctx.db
      .query("assessments")
      .withIndex("by_course", (q) => q.eq("courseId", course._id))
      .take(50);
    if (assessments.some((a) => !passed.has(a._id))) return false;
    // The programme's final exam, once opened by an admin, must be passed too.
    const exams = await ctx.db.query("exams").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(100);
    for (const exam of exams.filter((e) => e.published && isFinalExam(e))) {
      const attempts = await ctx.db.query("examAttempts").withIndex("by_user_and_exam", (q) => q.eq("userId", userId).eq("examId", exam._id)).take(20);
      if (!attempts.some((a) => a.passed === true)) return false;
    }
  }
  // A programme that includes the 4.4 capstone also needs the Blueprint Defence signed off.
  if (courses.some((c) => c.code === "4.4")) {
    const capstone = await ctx.db.query("capstones").withIndex("by_user", (q) => q.eq("userId", userId)).first();
    if (capstone?.status !== "commissioned") return false;
  }
  // A programme with no lessons yet can never be "complete".
  return lessonCount > 0;
}

export const claim = mutation({
  args: { programmeId: v.id("programmes") },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    if (!(await isEligible(ctx, user._id, args.programmeId))) {
      throw new ConvexError({
        code: "FORBIDDEN",
        message:
          "Complete every lesson, pass every assessment and final exam, and defend your Prophetic Blueprint to earn your certificate",
      });
    }
    return await issue(ctx, user, args.programmeId);
  },
});

export const issueTo = mutation({
  args: { userId: v.id("users"), programmeId: v.id("programmes") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const user = await ctx.db.get("users", args.userId);
    if (!user) {
      throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    }
    return await issue(ctx, user, args.programmeId);
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    return await ctx.db
      .query("certificates")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(20);
  },
});

// Public: anyone can verify a certificate by its code.
export const verify = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("certificates")
      .withIndex("by_code", (q) => q.eq("code", args.code.trim().toUpperCase()))
      .unique();
  },
});
