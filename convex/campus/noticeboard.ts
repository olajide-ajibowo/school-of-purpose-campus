import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireStaff, requireViewer } from "../lib/auth.ts";

export const board = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const notices = await ctx.db.query("canteenNotices").order("desc").take(20);
    const polls = await ctx.db.query("canteenPolls").order("desc").take(10);
    const pollViews = await Promise.all(
      polls.map(async (p) => {
        const votes = await ctx.db.query("canteenVotes").withIndex("by_poll", (q) => q.eq("pollId", p._id)).take(1000);
        const counts = p.options.map((_, i) => votes.filter((x) => x.optionIndex === i).length);
        const mine = votes.find((x) => x.userId === me._id);
        return { _id: p._id, question: p.question, options: p.options, open: p.open, counts, myVote: mine?.optionIndex ?? null };
      }),
    );
    return { notices, polls: pollViews };
  },
});

export const postNotice = mutation({
  args: { kind: v.union(v.literal("notice"), v.literal("prompt")), title: v.string(), body: v.string() },
  handler: async (ctx, args) => {
    const me = await requireStaff(ctx);
    if (!args.title.trim()) throw new ConvexError({ code: "BAD_REQUEST", message: "Title is required" });
    await ctx.db.insert("canteenNotices", { ...args, title: args.title.trim(), body: args.body.trim(), authorId: me._id });
    return null;
  },
});

export const removeNotice = mutation({
  args: { noticeId: v.id("canteenNotices") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    await ctx.db.delete("canteenNotices", args.noticeId);
    return null;
  },
});

export const createPoll = mutation({
  args: { question: v.string(), options: v.array(v.string()) },
  handler: async (ctx, args) => {
    const me = await requireStaff(ctx);
    const options = args.options.map((o) => o.trim()).filter(Boolean);
    if (!args.question.trim() || options.length < 2 || options.length > 6) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Add a question and 2 to 6 options" });
    }
    await ctx.db.insert("canteenPolls", { question: args.question.trim(), options, open: true, authorId: me._id });
    return null;
  },
});

export const closePoll = mutation({
  args: { pollId: v.id("canteenPolls") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    await ctx.db.patch("canteenPolls", args.pollId, { open: false });
    return null;
  },
});

// One vote per member; voting again changes the choice.
export const vote = mutation({
  args: { pollId: v.id("canteenPolls"), optionIndex: v.number() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const poll = await ctx.db.get("canteenPolls", args.pollId);
    if (!poll || !poll.open) throw new ConvexError({ code: "CONFLICT", message: "This poll is closed" });
    if (!Number.isInteger(args.optionIndex) || args.optionIndex < 0 || args.optionIndex >= poll.options.length) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Invalid option" });
    }
    const existing = await ctx.db
      .query("canteenVotes")
      .withIndex("by_poll_and_user", (q) => q.eq("pollId", poll._id).eq("userId", me._id))
      .unique();
    if (existing) await ctx.db.patch("canteenVotes", existing._id, { optionIndex: args.optionIndex });
    else await ctx.db.insert("canteenVotes", { pollId: poll._id, userId: me._id, optionIndex: args.optionIndex });
    return null;
  },
});
