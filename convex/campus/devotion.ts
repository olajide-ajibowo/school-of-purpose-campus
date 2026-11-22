import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireViewer } from "../lib/auth.ts";

export const myNotes = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const devotions = await ctx.db.query("devotions").order("desc").take(14);
    const out: Record<string, string> = {};
    for (const d of devotions) {
      const n = await ctx.db
        .query("devotionNotes")
        .withIndex("by_user_and_devotion", (q) => q.eq("userId", me._id).eq("devotionId", d._id))
        .unique();
      if (n) out[d._id] = n.note;
    }
    return out;
  },
});

// Reflection notes are private to their author.
export const saveNote = mutation({
  args: { devotionId: v.id("devotions"), note: v.string() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    if (args.note.length > 3000) throw new ConvexError({ code: "BAD_REQUEST", message: "Note is too long" });
    const existing = await ctx.db
      .query("devotionNotes")
      .withIndex("by_user_and_devotion", (q) => q.eq("userId", me._id).eq("devotionId", args.devotionId))
      .unique();
    const updatedAt = new Date().toISOString();
    if (existing) await ctx.db.patch("devotionNotes", existing._id, { note: args.note, updatedAt });
    else await ctx.db.insert("devotionNotes", { userId: me._id, devotionId: args.devotionId, note: args.note, updatedAt });
    return null;
  },
});
