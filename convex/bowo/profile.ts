import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { getViewer, requireViewer } from "../lib/auth.ts";

const SECTIONS = ["interests", "strengths", "values", "experiences", "needs", "skills", "patterns", "possibilities", "experiments", "bible", "lecturer"] as const;
const MAX_ITEMS = 300;
const MAX_TEXT = 1000;

const sectionV = v.union(...SECTIONS.map((s) => v.literal(s)));

function cleanText(raw: string): string {
  const t = raw.trim();
  if (!t || t.length > MAX_TEXT) {
    throw new ConvexError({ code: "BAD_REQUEST", message: `Please write between 1 and ${MAX_TEXT} characters.` });
  }
  return t;
}

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const me = await getViewer(ctx);
    if (!me) return null;
    const items = await ctx.db.query("bowoProfileItems").withIndex("by_user", (q) => q.eq("userId", me._id)).order("desc").take(MAX_ITEMS);
    const journey = await ctx.db.query("bowoJourney").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    const convos = await ctx.db.query("bowoConversations").withIndex("by_user_and_updatedAt", (q) => q.eq("userId", me._id)).take(1);
    return { items, stages: journey?.stages ?? [], hasConversation: convos.length > 0 };
  },
});

export const add = mutation({
  args: {
    section: sectionV,
    text: v.string(),
    origin: v.union(v.literal("user"), v.literal("ai")),
    sensitive: v.boolean(),
    conversationId: v.optional(v.id("bowoConversations")),
  },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const text = cleanText(args.text);
    if (args.conversationId) {
      const c = await ctx.db.get("bowoConversations", args.conversationId);
      if (!c || c.userId !== me._id) throw new ConvexError({ code: "NOT_FOUND", message: "Conversation not found" });
    }
    const existing = await ctx.db.query("bowoProfileItems").withIndex("by_user", (q) => q.eq("userId", me._id)).take(MAX_ITEMS);
    if (existing.length >= MAX_ITEMS) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Your profile is full. Please delete some older entries first." });
    }
    await ctx.db.insert("bowoProfileItems", {
      userId: me._id,
      section: args.section,
      text,
      origin: args.origin,
      sensitive: args.sensitive,
      conversationId: args.conversationId,
      updatedAt: new Date().toISOString(),
    });
    return null;
  },
});

// Editing or re-sectioning is the student's own correction, so an edited entry becomes theirs ("user").
export const update = mutation({
  args: { itemId: v.id("bowoProfileItems"), text: v.string(), section: v.string(), sensitive: v.boolean() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const item = await ctx.db.get("bowoProfileItems", args.itemId);
    if (!item || item.userId !== me._id) throw new ConvexError({ code: "NOT_FOUND", message: "Entry not found" });
    const text = cleanText(args.text);
    if (!(SECTIONS as readonly string[]).includes(args.section)) throw new ConvexError({ code: "BAD_REQUEST", message: "Unknown section" });
    await ctx.db.patch("bowoProfileItems", item._id, {
      text,
      section: args.section,
      sensitive: args.sensitive,
      origin: text === item.text ? item.origin : "user",
      updatedAt: new Date().toISOString(),
    });
    return null;
  },
});

export const remove = mutation({
  args: { itemId: v.id("bowoProfileItems") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const item = await ctx.db.get("bowoProfileItems", args.itemId);
    if (!item || item.userId !== me._id) throw new ConvexError({ code: "NOT_FOUND", message: "Entry not found" });
    await ctx.db.delete("bowoProfileItems", item._id);
    return null;
  },
});

// Wipes the whole profile and journey progress. Conversations are deleted separately.
export const removeAll = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const items = await ctx.db.query("bowoProfileItems").withIndex("by_user", (q) => q.eq("userId", me._id)).take(MAX_ITEMS);
    for (const i of items) await ctx.db.delete("bowoProfileItems", i._id);
    const j = await ctx.db.query("bowoJourney").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    if (j) await ctx.db.delete("bowoJourney", j._id);
    return items.length >= MAX_ITEMS ? "more" : "done";
  },
});
