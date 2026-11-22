import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { getViewer, requireViewer } from "../lib/auth.ts";

export const DEFAULT_WEEKLY_GOAL = 5;
// Enough history for a year-long streak without unbounded reads.
const MAX_PER_SOURCE = 500;

type ActivityKind = "lesson" | "assessment" | "devotion";

// Returns timestamps of real learning actions. Days are grouped on the client so
// streaks follow the student's own time zone.
export const myActivity = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;

    const [lessons, devotions, submissions, attempts] = await Promise.all([
      ctx.db.query("lessonProgress").withIndex("by_user", (q) => q.eq("userId", user._id)).order("desc").take(MAX_PER_SOURCE),
      ctx.db.query("devotionReads").withIndex("by_user", (q) => q.eq("userId", user._id)).order("desc").take(MAX_PER_SOURCE),
      ctx.db.query("submissions").withIndex("by_user", (q) => q.eq("userId", user._id)).order("desc").take(MAX_PER_SOURCE),
      ctx.db.query("examAttempts").withIndex("by_user_and_exam", (q) => q.eq("userId", user._id)).take(MAX_PER_SOURCE),
    ]);

    const events: { kind: ActivityKind; at: number }[] = [
      ...lessons.map((r) => ({ kind: "lesson" as const, at: r._creationTime })),
      ...devotions.map((r) => ({ kind: "devotion" as const, at: r._creationTime })),
      ...submissions.map((r) => ({ kind: "assessment" as const, at: Date.parse(r.submittedAt) })),
      ...attempts
        .filter((r) => r.status !== "in_progress")
        .map((r) => ({ kind: "assessment" as const, at: Date.parse(r.startedAt) })),
    ].filter((e) => Number.isFinite(e.at));

    return { events, weeklyGoal: user.weeklyGoal ?? DEFAULT_WEEKLY_GOAL };
  },
});

export const setWeeklyGoal = mutation({
  args: { goal: v.number() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    if (!Number.isInteger(args.goal) || args.goal < 1 || args.goal > 7) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Choose between 1 and 7 days" });
    }
    await ctx.db.patch("users", user._id, { weeklyGoal: args.goal });
    return null;
  },
});
