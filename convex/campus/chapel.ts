import { v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "../_generated/server";
import { requireAdmin, requireViewer } from "../lib/auth.ts";
import { recordActivity } from "../lib/push.ts";

export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireViewer(ctx);
    const devotions = await ctx.db.query("devotions").order("desc").take(400);
    const reads = await ctx.db
      .query("devotionReads")
      .withIndex("by_user", (q) => q.eq("userId", viewer._id))
      .take(1000);
    const readIds = new Set(reads.map((r) => r.devotionId));
    return await Promise.all(
      devotions.map(async (d) => ({
        ...d,
        isRead: readIds.has(d._id),
        audioUrl: d.audioId ? await ctx.storage.getUrl(d.audioId) : null,
      })),
    );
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

// Used by the "Chapel audio" workflow to publish Bowo Bible Project episodes.
export const audioUploadUrl = internalMutation({
  args: {},
  handler: async (ctx) => await ctx.storage.generateUploadUrl(),
});

export const audioExists = internalQuery({
  args: { title: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("devotions")
      .withIndex("by_title", (q) => q.eq("title", args.title))
      .first();
    return row?.audioId !== undefined;
  },
});

export const addAudio = internalMutation({
  args: {
    title: v.string(),
    scripture: v.string(),
    body: v.string(),
    book: v.string(),
    seq: v.number(),
    audioId: v.id("_storage"),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("devotions")
      .withIndex("by_title", (q) => q.eq("title", args.title))
      .first();
    if (existing) {
      if (existing.audioId && existing.audioId !== args.audioId) await ctx.storage.delete(existing.audioId);
      await ctx.db.patch("devotions", existing._id, { ...args, kind: "bible" });
      return existing._id;
    }
    return await ctx.db.insert("devotions", {
      ...args,
      kind: "bible",
      publishedAt: new Date().toISOString(),
    });
  },
});
