// The website guide video ("how to use the campus") in each language.
import { v } from "convex/values";
import { internalMutation, query } from "./_generated/server.js";

const ORDER = ["en", "yo", "ig", "fr", "es"];

// Public: anyone, signed in or not, can watch the guide.
export const videos = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("tourVideos").take(20);
    const out = await Promise.all(
      rows.map(async (r) => ({
        lang: r.lang,
        url: await ctx.storage.getUrl(r.videoId),
        poster: r.posterId ? await ctx.storage.getUrl(r.posterId) : null,
      })),
    );
    return out
      .filter((r): r is { lang: string; url: string; poster: string | null } => !!r.url)
      .sort((a, b) => ORDER.indexOf(a.lang) - ORDER.indexOf(b.lang));
  },
});

// Called by the video workflow after uploading a new version. The old files are deleted.
export const save = internalMutation({
  args: { lang: v.string(), videoId: v.id("_storage"), posterId: v.optional(v.id("_storage")) },
  handler: async (ctx, args): Promise<string> => {
    const old = await ctx.db.query("tourVideos").withIndex("by_lang", (q) => q.eq("lang", args.lang)).unique();
    if (old) {
      await ctx.storage.delete(old.videoId);
      if (old.posterId) await ctx.storage.delete(old.posterId);
      await ctx.db.patch("tourVideos", old._id, { videoId: args.videoId, posterId: args.posterId, updatedAt: new Date().toISOString() });
    } else {
      await ctx.db.insert("tourVideos", { ...args, updatedAt: new Date().toISOString() });
    }
    return `${args.lang}: saved`;
  },
});

// Takes a language's guide video off the site and deletes its files.
export const remove = internalMutation({
  args: { lang: v.string() },
  handler: async (ctx, args): Promise<string> => {
    const row = await ctx.db.query("tourVideos").withIndex("by_lang", (q) => q.eq("lang", args.lang)).unique();
    if (!row) return `${args.lang}: none`;
    await ctx.storage.delete(row.videoId);
    if (row.posterId) await ctx.storage.delete(row.posterId);
    await ctx.db.delete("tourVideos", row._id);
    return `${args.lang}: removed`;
  },
});
