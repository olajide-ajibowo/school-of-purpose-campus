import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { notify } from "../lib/notify.ts";
import { requireStaff, requireViewer } from "../lib/auth.ts";

function threadKey(a: Doc<"users">["_id"], b: Doc<"users">["_id"]): string {
  return [a, b].sort().join(":");
}

// Open reports with the reported content, for staff only.
export const openReports = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const reports = await ctx.db.query("squareReports").withIndex("by_status", (q) => q.eq("status", "open")).take(50);
    return await Promise.all(
      reports.map(async (r) => {
        const post = r.postId ? await ctx.db.get("squarePosts", r.postId) : null;
        const comment = r.commentId ? await ctx.db.get("squareComments", r.commentId) : null;
        const reporter = await ctx.db.get("users", r.reporterId);
        return {
          _id: r._id,
          reason: r.reason,
          reporterName: reporter?.name ?? reporter?.email ?? "Student",
          text: post?.body ?? comment?.body ?? "(already removed)",
          kind: r.postId ? ("post" as const) : ("comment" as const),
        };
      }),
    );
  },
});

export const resolve = mutation({
  args: { reportId: v.id("squareReports"), hideContent: v.boolean() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const r = await ctx.db.get("squareReports", args.reportId);
    if (!r) return null;
    if (args.hideContent) {
      if (r.postId) await ctx.db.patch("squarePosts", r.postId, { hidden: true });
      if (r.commentId) await ctx.db.patch("squareComments", r.commentId, { hidden: true });
    }
    await ctx.db.patch("squareReports", r._id, { status: "resolved" });
    return null;
  },
});

// ---- Direct messages ----

export const people = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const users = await ctx.db.query("users").take(200);
    return users.filter((u) => u._id !== me._id).map((u) => ({ _id: u._id, name: u.name ?? u.email ?? "Student" }));
  },
});

export const thread = query({
  args: { withId: v.id("users") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const rows = await ctx.db
      .query("squareMessages")
      .withIndex("by_thread", (q) => q.eq("threadKey", threadKey(me._id, args.withId)))
      .order("desc")
      .take(100);
    return rows.reverse().map((m) => ({ _id: m._id, body: m.body, mine: m.fromId === me._id, at: m._creationTime }));
  },
});

export const send = mutation({
  args: { toId: v.id("users"), body: v.string() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const body = args.body.trim();
    if (!body || body.length > 1000) throw new ConvexError({ code: "BAD_REQUEST", message: "Message must be 1 to 1000 characters" });
    if (args.toId === me._id) throw new ConvexError({ code: "BAD_REQUEST", message: "Pick someone else" });
    const recipient = await ctx.db.get("users", args.toId);
    if (!recipient) throw new ConvexError({ code: "NOT_FOUND", message: "Person not found" });
    const blocked = await ctx.db
      .query("squareBlocks")
      .withIndex("by_blocker_and_blocked", (q) => q.eq("blockerId", args.toId).eq("blockedId", me._id))
      .unique();
    if (blocked) throw new ConvexError({ code: "FORBIDDEN", message: "This person is not accepting messages from you" });
    const recent = await ctx.db
      .query("squareMessages")
      .withIndex("by_from", (q) => q.eq("fromId", me._id).gt("_creationTime", Date.now() - 60_000))
      .take(20);
    if (recent.length >= 20) throw new ConvexError({ code: "BAD_REQUEST", message: "Slow down a little" });
    await ctx.db.insert("squareMessages", { threadKey: threadKey(me._id, args.toId), fromId: me._id, toId: args.toId, body, read: false });
    await notify(ctx, args.toId, "messages", "New message from " + (me.name ?? "a student"), body.slice(0, 300), "/square", me.displayName ?? me.name ?? "a student");
    return null;
  },
});

export const markRead = mutation({
  args: { withId: v.id("users") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const unread = await ctx.db.query("squareMessages").withIndex("by_to_and_read", (q) => q.eq("toId", me._id).eq("read", false)).take(100);
    for (const m of unread) if (m.fromId === args.withId) await ctx.db.patch("squareMessages", m._id, { read: true });
    return null;
  },
});

export const unreadCount = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const unread = await ctx.db.query("squareMessages").withIndex("by_to_and_read", (q) => q.eq("toId", me._id).eq("read", false)).take(100);
    return unread.length;
  },
});
