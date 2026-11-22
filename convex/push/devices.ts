import { v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "../_generated/server";
import { requireViewer } from "../lib/auth.ts";

export const storeDevice = internalMutation({
  args: { secret: v.string(), userId: v.id("users"), subscription: v.string() },
  handler: async (ctx, args) => {
    const user = await ctx.db.get("users", args.userId);
    if (!user) return null;
    const endpoint = (JSON.parse(args.subscription) as { endpoint?: string }).endpoint;
    // One row per browser: replace any earlier row for the same endpoint.
    for (const row of await ctx.db.query("pushIdentities").withIndex("by_user", (q) => q.eq("userId", user._id)).take(50)) {
      if (row.subscription && (JSON.parse(row.subscription) as { endpoint?: string }).endpoint === endpoint) await ctx.db.delete("pushIdentities", row._id);
    }
    await ctx.db.insert("pushIdentities", { secret: args.secret, visitorId: user._id, userId: user._id, subscription: args.subscription });
    return null;
  },
});

// The saved browser subscriptions for these targets.
export const subscriptionsFor = internalQuery({
  args: { visitorIds: v.array(v.string()) },
  handler: async (ctx, args) => {
    const out: { secret: string; subscription: string }[] = [];
    for (const id of new Set(args.visitorIds)) {
      for (const row of await ctx.db.query("pushIdentities").withIndex("by_visitor", (q) => q.eq("visitorId", id)).take(20)) {
        if (row.subscription) out.push({ secret: row.secret, subscription: row.subscription });
      }
    }
    return out;
  },
});

export const removeDevice = internalMutation({
  args: { secret: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db.query("pushIdentities").withIndex("by_secret", (q) => q.eq("secret", args.secret)).first();
    if (!row) return null;
    await ctx.db.delete("pushIdentities", row._id);
    // Stop a pending streak nudge once the person has no devices left.
    const another = await ctx.db.query("pushIdentities").withIndex("by_user", (q) => q.eq("userId", row.userId)).first();
    if (!another) {
      const reminder = await ctx.db.query("pushReminders").withIndex("by_user", (q) => q.eq("userId", row.userId)).unique();
      if (reminder) {
        await ctx.scheduler.cancel(reminder.nudgeJobId);
        await ctx.db.delete("pushReminders", reminder._id);
      }
    }
    return null;
  },
});

export const prefs = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const p = await ctx.db.query("notificationPrefs").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    return {
      pushClasses: p?.pushClasses ?? true,
      pushAnnouncements: p?.pushAnnouncements ?? true,
      pushStreak: p?.pushStreak ?? true,
    };
  },
});

export const setPrefs = mutation({
  args: { pushClasses: v.boolean(), pushAnnouncements: v.boolean(), pushStreak: v.boolean() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const p = await ctx.db.query("notificationPrefs").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    if (p) await ctx.db.patch("notificationPrefs", p._id, args);
    else await ctx.db.insert("notificationPrefs", { userId: me._id, reviews: true, messages: true, ...args });
    return null;
  },
});
