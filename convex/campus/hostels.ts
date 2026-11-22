import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { requireViewer } from "../lib/auth.ts";

async function findMembership(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">,
  hostelId: Id<"hostels">,
): Promise<Doc<"hostelMembers"> | null> {
  return await ctx.db
    .query("hostelMembers")
    .withIndex("by_user_and_hostel", (q) =>
      q.eq("userId", userId).eq("hostelId", hostelId),
    )
    .first();
}

export const list = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireViewer(ctx);
    const hostels = await ctx.db.query("hostels").order("desc").take(50);
    const mine = await ctx.db
      .query("hostelMembers")
      .withIndex("by_user", (q) => q.eq("userId", viewer._id))
      .take(100);
    const mineIds = new Set(mine.map((m) => m.hostelId));
    return await Promise.all(
      hostels.map(async (h) => {
        const members = await ctx.db
          .query("hostelMembers")
          .withIndex("by_hostel", (q) => q.eq("hostelId", h._id))
          .take(100);
        return { ...h, memberCount: members.length, isMember: mineIds.has(h._id) };
      }),
    );
  },
});

export const create = mutation({
  args: { name: v.string(), description: v.string() },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    const name = args.name.trim();
    if (!name) throw new ConvexError({ code: "BAD_REQUEST", message: "Name is required" });
    const hostelId = await ctx.db.insert("hostels", {
      name,
      description: args.description.trim(),
      createdBy: viewer._id,
    });
    await ctx.db.insert("hostelMembers", { hostelId, userId: viewer._id });
    return hostelId;
  },
});

export const join = mutation({
  args: { hostelId: v.id("hostels") },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!(await findMembership(ctx, viewer._id, args.hostelId))) {
      await ctx.db.insert("hostelMembers", { hostelId: args.hostelId, userId: viewer._id });
    }
    return null;
  },
});

export const leave = mutation({
  args: { hostelId: v.id("hostels") },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    const m = await findMembership(ctx, viewer._id, args.hostelId);
    if (m) await ctx.db.delete("hostelMembers", m._id);
    return null;
  },
});

// Check-ins are visible to members only.
export const posts = query({
  args: { hostelId: v.id("hostels") },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!(await findMembership(ctx, viewer._id, args.hostelId))) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Join this hostel to see check-ins" });
    }
    return await ctx.db
      .query("hostelPosts")
      .withIndex("by_hostel", (q) => q.eq("hostelId", args.hostelId))
      .order("desc")
      .take(50);
  },
});

export const post = mutation({
  args: { hostelId: v.id("hostels"), text: v.string() },
  handler: async (ctx, args) => {
    const viewer = await requireViewer(ctx);
    if (!(await findMembership(ctx, viewer._id, args.hostelId))) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Join this hostel first" });
    }
    const text = args.text.trim();
    if (!text) throw new ConvexError({ code: "BAD_REQUEST", message: "Write something first" });
    await ctx.db.insert("hostelPosts", {
      hostelId: args.hostelId,
      userId: viewer._id,
      authorName: viewer.name ?? "Student",
      text,
      createdAt: new Date().toISOString(),
    });
    return null;
  },
});
