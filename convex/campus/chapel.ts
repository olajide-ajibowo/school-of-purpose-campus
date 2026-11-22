import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireAdmin, requireViewer } from "../lib/auth.ts";
import { recordActivity } from "../lib/push.ts";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireViewer(ctx);
    const devotions = await ctx.db.query("devotions").order("desc").take(14);
    const reads = await ctx.db
      .query("devotionReads")
      .withIndex("by_user", (q) => q.eq("userId", viewer._id))
      .take(200);
    const readIds = new Set(reads.map((r) => r.devotionId));
    return devotions.map((d) => ({ ...d, isRead: readIds.has(d._id) }));
  },
});

export const markRead = mutation({
  args: { devotionId: v.id("devotions") },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    const existing = await ctx.db
      .query("devotionReads")
      .withIndex("by_user_and_devotion", (q) =>
        q.eq("userId", viewer._id).eq("devotionId", args.devotionId),
      )
      .first();
    if (!existing) {
      await ctx.db.insert("devotionReads", {
        userId: viewer._id,
        devotionId: args.devotionId,
      });
    }
    await recordActivity(ctx, viewer._id);
    return null;
  },
});

export const create = mutation({
  args: {
    title: v.string(),
    scripture: v.string(),
    body: v.string(),
    kind: v.union(v.literal("devotional"), v.literal("prayer"), v.literal("teaching")),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.insert("devotions", {
      ...args,
      publishedAt: new Date().toISOString(),
    });
  },
});

export const remove = mutation({
  args: { devotionId: v.id("devotions") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete("devotions", args.devotionId);
    return null;
  },
});
