import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { notify } from "../lib/notify.ts";
import { isAdminRole, requireAdmin, requireViewer } from "../lib/auth.ts";

export const approved = query({
  args: {},
  handler: async (ctx) => {
    await requireViewer(ctx);
    return await ctx.db.query("accommodationListings").withIndex("by_status", (q) => q.eq("status", "approved")).order("desc").take(50);
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    return await ctx.db.query("accommodationListings").withIndex("by_owner", (q) => q.eq("ownerId", me._id)).order("desc").take(20);
  },
});

export const pending = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    if (!isAdminRole(me.role)) return [];
    return await ctx.db.query("accommodationListings").withIndex("by_status", (q) => q.eq("status", "pending")).take(50);
  },
});

export const submit = mutation({
  args: { title: v.string(), description: v.string(), location: v.string(), price: v.string(), contact: v.string() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    if (!args.title.trim() || !args.location.trim() || !args.contact.trim()) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Title, location and contact are required" });
    }
    const open = await ctx.db.query("accommodationListings").withIndex("by_owner", (q) => q.eq("ownerId", me._id)).take(50);
    if (open.filter((l) => l.status === "pending").length >= 3) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "You already have 3 listings waiting for review" });
    }
    await ctx.db.insert("accommodationListings", {
      ownerId: me._id,
      title: args.title.trim(),
      description: args.description.trim(),
      location: args.location.trim(),
      price: args.price.trim(),
      contact: args.contact.trim(),
      status: "pending",
    });
    return null;
  },
});

export const review = mutation({
  args: { listingId: v.id("accommodationListings"), approve: v.boolean(), note: v.optional(v.string()) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const listing = await ctx.db.get("accommodationListings", args.listingId);
    if (listing) {
      await notify(ctx, listing.ownerId, "reviews", args.approve ? "Listing approved" : "Listing not approved", listing.title, "/campus/accommodation");
    }
    await ctx.db.patch("accommodationListings", args.listingId, {
      status: args.approve ? "approved" : "rejected",
      reviewNote: args.note?.trim() || undefined,
    });
    return null;
  },
});

export const remove = mutation({
  args: { listingId: v.id("accommodationListings") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const l = await ctx.db.get("accommodationListings", args.listingId);
    if (!l) return null;
    if (l.ownerId !== me._id && !isAdminRole(me.role)) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Not your listing" });
    }
    await ctx.db.delete("accommodationListings", l._id);
    return null;
  },
});
