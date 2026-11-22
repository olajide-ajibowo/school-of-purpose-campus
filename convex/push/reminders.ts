import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { audience, sendPush } from "../lib/push.ts";
import { wantsCategory } from "../lib/notify.ts";

const MAX_STUDENTS = 500;

// Fires about 30 minutes before a class: in-app notice, email and push to every active student in the cohort.
export const classReminder = internalMutation({
  args: { sessionId: v.id("sessions"), startsAt: v.string() },
  handler: async (ctx, args) => {
    const session = await ctx.db.get("sessions", args.sessionId);
    // Skip if the class was deleted or moved since this reminder was scheduled.
    if (!session || session.startsAt !== args.startsAt) return null;
    const enrolments = await ctx.db
      .query("enrolments")
      .withIndex("by_cohort", (q) => q.eq("cohortId", session.cohortId))
      .take(MAX_STUDENTS);
    const userIds = enrolments.filter((e) => e.status === "active").map((e) => e.userId);
    const minutes = Math.max(1, Math.round((Date.parse(session.startsAt) - Date.now()) / 60000));
    const title = `Class soon: ${session.title}`;
    const body = `Starts in about ${minutes} minutes with ${session.lecturerName}. Tap to open the class.`;
    const link = `/classes/${session._id}`;

    const emailTo: Id<"users">[] = [];
    for (const userId of userIds) {
      if (!(await wantsCategory(ctx, userId, "classes"))) continue;
      await ctx.db.insert("notifications", { userId, category: "classes", title, body, link, read: false });
      emailTo.push(userId);
    }
    if (emailTo.length > 0) {
      await ctx.scheduler.runAfter(0, internal.emails.send.classReminder, {
        userIds: emailTo,
        title: session.title,
        lecturerName: session.lecturerName,
        minutes,
        path: link,
      });
    }

    const targets = await audience(ctx, "pushClasses", userIds);
    await sendPush(ctx, targets, title, body, link);
    return null;
  },
});

export const streakNudge = internalMutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const row = await ctx.db.query("pushReminders").withIndex("by_user", (q) => q.eq("userId", args.userId)).unique();
    if (row) await ctx.db.delete("pushReminders", row._id);
    const targets = await audience(ctx, "pushStreak", [args.userId]);
    await sendPush(ctx, targets, "Keep your streak going", "A short lesson or today's devotion keeps your learning streak alive.", "/dashboard");
    return null;
  },
});
