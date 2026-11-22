import { v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth.ts";
import { audience, sendPush } from "./lib/push.ts";

export const list = query({
  args: {},
  handler: async (ctx) => {
    return await ctx.db.query("announcements").order("desc").take(10);
  },
});

export const create = mutation({
  args: { title: v.string(), body: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const id = await ctx.db.insert("announcements", {
      ...args,
      createdAt: new Date().toISOString(),
    });
    const targets = await audience(ctx, "pushAnnouncements");
    await sendPush(ctx, targets, `Announcement: ${args.title}`, args.body.slice(0, 160), "/dashboard");
    return id;
  },
});

export const remove = mutation({
  args: { announcementId: v.id("announcements") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.delete("announcements", args.announcementId);
    return null;
  },
});
