import type { QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

// Attempts a student may use on an exam: the exam's own limit plus any extra given when they
// repeated the classes with a new cohort.
export async function attemptsAllowed(ctx: QueryCtx, userId: Id<"users">, exam: Doc<"exams">): Promise<number> {
  const row = await ctx.db.query("examAllowances").withIndex("by_user_and_exam", (q) => q.eq("userId", userId).eq("examId", exam._id)).unique();
  return exam.maxAttempts + (row?.extra ?? 0);
}
