// Lesson videos and notes are served from the website itself (/lesson-media/), not from Convex
// storage, so they don't use storage space and no storage clean-up can remove them.
import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server.js";

export const list = internalQuery({
  args: {},
  handler: async (ctx) =>
    (await ctx.db.query("lessons").take(2000))
      .filter((l) => l.mediaUrl)
      .map((l) => ({ id: l._id, kind: l.kind, url: l.mediaUrl!, title: l.title })),
});

// Points lessons at their file on the website. Only accepts /lesson-media/ addresses.
export const point = internalMutation({
  args: { items: v.array(v.object({ id: v.id("lessons"), url: v.string() })) },
  handler: async (ctx, { items }) => {
    let n = 0;
    for (const { id, url } of items) {
      if (!url.startsWith("/lesson-media/")) throw new Error(`Not a lesson-media address: ${url}`);
      await ctx.db.patch("lessons", id, { mediaUrl: url });
      n++;
    }
    return { updated: n };
  },
});
