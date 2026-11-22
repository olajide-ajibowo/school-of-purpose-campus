import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth.ts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Public form. The hidden "website" field is a trap for bots: people never fill it in.
export const submit = mutation({
  args: { name: v.string(), email: v.string(), subject: v.string(), message: v.string(), website: v.string() },
  handler: async (ctx, args) => {
    if (args.website) return null;
    const email = args.email.trim().toLowerCase();
    const message = args.message.trim();
    if (!args.name.trim() || !EMAIL.test(email) || message.length < 10 || message.length > 3000) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Please add your name, a valid email and a message of at least 10 characters" });
    }
    const recent = await ctx.db
      .query("contactMessages")
      .withIndex("by_email", (q) => q.eq("email", email).gt("_creationTime", Date.now() - 3_600_000))
      .take(3);
    if (recent.length >= 3) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "You have sent several messages recently. Please wait a while." });
    }
    await ctx.db.insert("contactMessages", {
      name: args.name.trim().slice(0, 100),
      email,
      subject: args.subject.trim().slice(0, 150),
      message,
      status: "new",
    });
    return null;
  },
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("contactMessages").order("desc").take(100);
  },
});

export const setStatus = mutation({
  args: { messageId: v.id("contactMessages"), status: v.union(v.literal("new"), v.literal("handled")) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch("contactMessages", args.messageId, { status: args.status });
    return null;
  },
});

export const remove = mutation({
  args: { messageId: v.id("contactMessages") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete("contactMessages", args.messageId);
    return null;
  },
});
