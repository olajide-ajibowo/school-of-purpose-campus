import { v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "../_generated/server";
import { ConvexError } from "convex/values";
import { requireChapelEditor, requireViewer } from "../lib/auth.ts";
import { recordActivity } from "../lib/push.ts";
import type { Id } from "../_generated/dataModel";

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
        // Bible Study audio is served by the website itself (/bible-audio/...), not from file storage.
        audioUrl: d.audioId && d.kind !== "bible" ? await ctx.storage.getUrl(d.audioId) : null,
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
    await requireChapelEditor(ctx);
    return await ctx.db.insert("devotions", {
      ...args,
      publishedAt: new Date().toISOString(),
    });
  },
});

// Audio Bible Study episodes come from the audio workflow and can't be edited or removed here.
async function editablePost(ctx: Parameters<typeof requireChapelEditor>[0], devotionId: Id<"devotions">) {
  await requireChapelEditor(ctx);
  const post = await ctx.db.get("devotions", devotionId);
  if (!post) throw new ConvexError({ code: "NOT_FOUND", message: "This post no longer exists" });
  if (post.kind === "bible") throw new ConvexError({ code: "FORBIDDEN", message: "Audio Bible Study episodes can't be changed here" });
  return post;
}

export const update = mutation({
  args: {
    devotionId: v.id("devotions"),
    title: v.string(),
    scripture: v.string(),
    body: v.string(),
    kind: v.union(v.literal("devotional"), v.literal("prayer"), v.literal("teaching")),
  },
  handler: async (ctx, { devotionId, ...fields }) => {
    await editablePost(ctx, devotionId);
    if (!fields.title.trim() || !fields.scripture.trim() || !fields.body.trim()) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Fill in the title, scripture and message" });
    }
    await ctx.db.patch("devotions", devotionId, fields);
    return null;
  },
});

export const remove = mutation({
  args: { devotionId: v.id("devotions") },
  handler: async (ctx, args) => {
    await editablePost(ctx, args.devotionId);
    await ctx.db.delete("devotions", args.devotionId);
    for (const r of await ctx.db.query("devotionReads").withIndex("by_devotion", (q) => q.eq("devotionId", args.devotionId)).take(5000)) {
      await ctx.db.delete("devotionReads", r._id);
    }
    return null;
  },
});

// How many students have marked a post as read. Only for those who manage the Chapel.
export const readCount = query({
  args: { devotionId: v.id("devotions") },
  handler: async (ctx, args) => {
    await requireChapelEditor(ctx);
    return (await ctx.db.query("devotionReads").withIndex("by_devotion", (q) => q.eq("devotionId", args.devotionId)).take(10000)).length;
  },
});

// Used by the "Chapel audio" workflow to post Bowo Bible Project episodes. Only the text is kept here;
// the MP3s go to the "bible-audio" branch and are served by the website.
export const audioExists = internalQuery({
  args: { title: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db
      .query("devotions")
      .withIndex("by_title", (q) => q.eq("title", args.title))
      .first();
    return row?.kind === "bible";
  },
});

export const addAudio = internalMutation({
  args: {
    title: v.string(),
    scripture: v.string(),
    body: v.string(),
    book: v.string(),
    seq: v.number(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("devotions")
      .withIndex("by_title", (q) => q.eq("title", args.title))
      .first();
    if (existing) {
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
