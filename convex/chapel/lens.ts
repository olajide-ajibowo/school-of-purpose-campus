import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { getViewer, isAdminRole, requireAdmin } from "../lib/auth";

// The Purpose Lens notes for one chapter, for the verse study page.
export const forChapter = query({
  args: { osis: v.string(), chapter: v.number() },
  handler: async (ctx, { osis, chapter }) => {
    const viewer = await getViewer(ctx);
    const notes = await ctx.db.query("purposeNotes").withIndex("by_osis_and_chapter", (q) => q.eq("osis", osis).eq("chapter", chapter)).take(200);
    return {
      canEdit: !!viewer && isAdminRole(viewer.role),
      notes: notes.map((n) => ({ verse: n.verse, body: n.body })),
    };
  },
});

export const save = mutation({
  args: { osis: v.string(), chapter: v.number(), verse: v.number(), body: v.string() },
  handler: async (ctx, a) => {
    const admin = await requireAdmin(ctx);
    const body = a.body.trim().slice(0, 8000);
    const existing = (await ctx.db.query("purposeNotes").withIndex("by_osis_and_chapter", (q) => q.eq("osis", a.osis).eq("chapter", a.chapter)).take(200)).find((n) => n.verse === a.verse);
    if (!body) { if (existing) await ctx.db.delete("purposeNotes", existing._id); return null; }
    const doc = { osis: a.osis, chapter: a.chapter, verse: a.verse, body, authorId: admin._id, updatedAt: new Date().toISOString() };
    if (existing) await ctx.db.patch("purposeNotes", existing._id, doc);
    else await ctx.db.insert("purposeNotes", doc);
    return null;
  },
});
