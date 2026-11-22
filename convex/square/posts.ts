import { ConvexError, v } from "convex/values";
import { notify } from "../lib/notify.ts";
import { paginationOptsValidator } from "convex/server";
import { mutation, query } from "../_generated/server";
import type { MutationCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { isStaffRole, requireViewer } from "../lib/auth.ts";

const MAX_LEN = 1000;
const MAX_POSTS_PER_MINUTE = 3;
const MAX_COMMENTS_PER_MINUTE = 6;

function clean(body: string): string {
  const text = body.trim();
  if (!text) throw new ConvexError({ code: "BAD_REQUEST", message: "Write something first" });
  if (text.length > MAX_LEN) {
    throw new ConvexError({ code: "BAD_REQUEST", message: `Keep it under ${MAX_LEN} characters` });
  }
  return text;
}

// Stops floods: counts the author's own recent rows through an index.
async function assertRate(ctx: MutationCtx, table: "squarePosts" | "squareComments", userId: Doc<"users">["_id"], max: number) {
  const since = Date.now() - 60_000;
  const recent = await ctx.db
    .query(table)
    .withIndex("by_author", (q) => q.eq("authorId", userId).gt("_creationTime", since))
    .take(max);
  if (recent.length >= max) {
    throw new ConvexError({ code: "BAD_REQUEST", message: "You are posting too fast. Please wait a minute." });
  }
}

export const feed = query({
  args: { paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const result = await ctx.db
      .query("squarePosts")
      .withIndex("by_hidden", (q) => q.eq("hidden", false))
      .order("desc")
      .paginate(args.paginationOpts);
    const blocks = await ctx.db.query("squareBlocks").withIndex("by_blocker", (q) => q.eq("blockerId", me._id)).take(200);
    const blocked = new Set(blocks.map((b) => b.blockedId));
    const page = await Promise.all(
      result.page.map(async (p) => {
        const author = await ctx.db.get("users", p.authorId);
        const isBlocked = blocked.has(p.authorId);
        const liked = await ctx.db
          .query("squareReactions")
          .withIndex("by_post_and_user", (q) => q.eq("postId", p._id).eq("userId", me._id))
          .unique();
        return {
          _id: p._id,
          _creationTime: p._creationTime,
          authorId: p.authorId,
          authorName: author?.name ?? author?.email ?? "Student",
          // Blocked authors stay in the page so pagination is not broken, but their text is withheld.
          body: isBlocked ? "" : p.body,
          blocked: isBlocked,
          likeCount: p.likeCount,
          commentCount: p.commentCount,
          liked: liked !== null,
          mine: p.authorId === me._id,
        };
      }),
    );
    return { ...result, page };
  },
});

export const create = mutation({
  args: { body: v.string() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const body = clean(args.body);
    await assertRate(ctx, "squarePosts", me._id, MAX_POSTS_PER_MINUTE);
    await ctx.db.insert("squarePosts", { authorId: me._id, body, likeCount: 0, commentCount: 0, hidden: false });
    return null;
  },
});

export const remove = mutation({
  args: { postId: v.id("squarePosts") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const post = await ctx.db.get("squarePosts", args.postId);
    if (!post) return null;
    if (post.authorId !== me._id && !isStaffRole(me.role)) {
      throw new ConvexError({ code: "FORBIDDEN", message: "You can only delete your own posts" });
    }
    await ctx.db.patch("squarePosts", post._id, { hidden: true });
    return null;
  },
});

export const toggleLike = mutation({
  args: { postId: v.id("squarePosts") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const post = await ctx.db.get("squarePosts", args.postId);
    if (!post || post.hidden) throw new ConvexError({ code: "NOT_FOUND", message: "Post not found" });
    const existing = await ctx.db
      .query("squareReactions")
      .withIndex("by_post_and_user", (q) => q.eq("postId", post._id).eq("userId", me._id))
      .unique();
    if (existing) {
      await ctx.db.delete("squareReactions", existing._id);
      await ctx.db.patch("squarePosts", post._id, { likeCount: Math.max(0, post.likeCount - 1) });
    } else {
      await ctx.db.insert("squareReactions", { postId: post._id, userId: me._id });
      await ctx.db.patch("squarePosts", post._id, { likeCount: post.likeCount + 1 });
    }
    return null;
  },
});

export const comments = query({
  args: { postId: v.id("squarePosts") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const rows = await ctx.db.query("squareComments").withIndex("by_post", (q) => q.eq("postId", args.postId)).take(100);
    const blocks = await ctx.db.query("squareBlocks").withIndex("by_blocker", (q) => q.eq("blockerId", me._id)).take(200);
    const blocked = new Set(blocks.map((b) => b.blockedId));
    const visible = rows.filter((c) => !c.hidden && !blocked.has(c.authorId));
    return await Promise.all(
      visible.map(async (c) => {
        const author = await ctx.db.get("users", c.authorId);
        return {
          _id: c._id,
          authorId: c.authorId,
          authorName: author?.name ?? author?.email ?? "Student",
          body: c.body,
          _creationTime: c._creationTime,
          mine: c.authorId === me._id,
        };
      }),
    );
  },
});

export const addComment = mutation({
  args: { postId: v.id("squarePosts"), body: v.string() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const body = clean(args.body);
    const post = await ctx.db.get("squarePosts", args.postId);
    if (!post || post.hidden) throw new ConvexError({ code: "NOT_FOUND", message: "Post not found" });
    await assertRate(ctx, "squareComments", me._id, MAX_COMMENTS_PER_MINUTE);
    await ctx.db.insert("squareComments", { postId: post._id, authorId: me._id, body, hidden: false });
    await ctx.db.patch("squarePosts", post._id, { commentCount: post.commentCount + 1 });
    // Tell the post author about a reply (not for their own comments).
    if (post.authorId !== me._id) await notify(ctx, post.authorId, "messages", "New reply on your Square post from " + (me.name ?? "a student"), body.slice(0, 300), "/square", me.displayName ?? me.name ?? "a student");
    return null;
  },
});

export const removeComment = mutation({
  args: { commentId: v.id("squareComments") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const c = await ctx.db.get("squareComments", args.commentId);
    if (!c) return null;
    if (c.authorId !== me._id && !isStaffRole(me.role)) {
      throw new ConvexError({ code: "FORBIDDEN", message: "You can only delete your own comments" });
    }
    await ctx.db.patch("squareComments", c._id, { hidden: true });
    return null;
  },
});

export const toggleBlock = mutation({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    if (args.userId === me._id) throw new ConvexError({ code: "BAD_REQUEST", message: "You cannot block yourself" });
    const existing = await ctx.db
      .query("squareBlocks")
      .withIndex("by_blocker_and_blocked", (q) => q.eq("blockerId", me._id).eq("blockedId", args.userId))
      .unique();
    if (existing) {
      await ctx.db.delete("squareBlocks", existing._id);
      return false;
    }
    await ctx.db.insert("squareBlocks", { blockerId: me._id, blockedId: args.userId });
    return true;
  },
});

export const report = mutation({
  args: { postId: v.optional(v.id("squarePosts")), commentId: v.optional(v.id("squareComments")), reason: v.string() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    if (!args.postId && !args.commentId) throw new ConvexError({ code: "BAD_REQUEST", message: "Nothing to report" });
    const reason = args.reason.trim().slice(0, 500);
    if (!reason) throw new ConvexError({ code: "BAD_REQUEST", message: "Please tell us what is wrong" });
    await ctx.db.insert("squareReports", { ...args, reason, reporterId: me._id, status: "open" });
    return null;
  },
});

// How many posts went up in the Square in the last day, for the campus map sign.
export const recentCount = query({
  args: {},
  handler: async (ctx) => {
    await requireViewer(ctx);
    const since = Date.now() - 86_400_000;
    const rows = await ctx.db.query("squarePosts").withIndex("by_hidden", (q) => q.eq("hidden", false).gt("_creationTime", since)).take(100);
    return rows.length;
  },
});
