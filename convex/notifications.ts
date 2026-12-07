import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireViewer } from "./lib/auth.ts";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    return await ctx.db.query("notifications").withIndex("by_user", (q) => q.eq("userId", me._id)).order("desc").take(50);
  },
});

export const unreadCount = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_user_and_read", (q) => q.eq("userId", me._id).eq("read", false))
      .take(100);
    return rows.length;
  },
});

export const markRead = mutation({
  args: { notificationId: v.id("notifications") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const n = await ctx.db.get("notifications", args.notificationId);
    if (n && n.userId === me._id) await ctx.db.patch("notifications", n._id, { read: true });
    return null;
  },
});

export const markAllRead = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const rows = await ctx.db
      .query("notifications")
      .withIndex("by_user_and_read", (q) => q.eq("userId", me._id).eq("read", false))
      .take(100);
    for (const n of rows) await ctx.db.patch("notifications", n._id, { read: true });
    return null;
  },
});

export const prefs = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const p = await ctx.db.query("notificationPrefs").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    return { reviews: p?.reviews ?? true, messages: p?.messages ?? true, classes: p?.classes ?? true, email: p?.email ?? true, engagement: p?.engagement ?? true, weeklyLetter: p?.weeklyLetter ?? true };
  },
});

export const setPrefs = mutation({
  args: { reviews: v.boolean(), messages: v.boolean(), classes: v.boolean(), email: v.optional(v.boolean()), engagement: v.optional(v.boolean()), weeklyLetter: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const p = await ctx.db.query("notificationPrefs").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    if (p) await ctx.db.patch("notificationPrefs", p._id, args);
    else await ctx.db.insert("notificationPrefs", { userId: me._id, ...args });
    return null;
  },
});
