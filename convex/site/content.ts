import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { requireAdmin } from "../lib/auth.ts";

const MAX_TEXT = 5000;
const KEY = /^[a-z][a-zA-Z0-9.]{1,80}$/;

function checkKey(key: string) {
  if (!KEY.test(key)) throw new ConvexError({ code: "BAD_REQUEST", message: "Unknown content field" });
}

// Public: every changed field, as text or a picture link. Pages fall back to their own wording.
export const all = query({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("siteContent").take(1000);
    const out: Record<string, string> = {};
    for (const r of rows) {
      if (r.storageId) {
        const url = await ctx.storage.getUrl(r.storageId);
        if (url) out[r.key] = url;
      } else if (r.text !== undefined) out[r.key] = r.text;
    }
    return out;
  },
});

// Admin: when each field was last changed, and by whom.
export const changes = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("siteContent").take(1000);
    return rows.map((r) => ({ key: r.key, updatedAt: r.updatedAt, updatedBy: r.updatedBy ?? null }));
  },
});

async function upsert(ctx: MutationCtx, key: string, patch: { text?: string; storageId?: Id<"_storage"> }, by: string) {
  const existing = await ctx.db.query("siteContent").withIndex("by_key", (q) => q.eq("key", key)).unique();
  const updatedAt = new Date().toISOString();
  if (existing) {
    if (existing.storageId && existing.storageId !== patch.storageId) await ctx.storage.delete(existing.storageId);
    await ctx.db.replace("siteContent", existing._id, { key, ...patch, updatedAt, updatedBy: by });
  } else {
    await ctx.db.insert("siteContent", { key, ...patch, updatedAt, updatedBy: by });
  }
}

export const saveText = mutation({
  args: { key: v.string(), text: v.string() },
  handler: async (ctx, args) => {
    const me = await requireAdmin(ctx);
    checkKey(args.key);
    if (args.text.length > MAX_TEXT) throw new ConvexError({ code: "BAD_REQUEST", message: `Keep it under ${MAX_TEXT} characters` });
    await upsert(ctx, args.key, { text: args.text }, me.name ?? me.email ?? "Admin");
    return null;
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const saveImage = mutation({
  args: { key: v.string(), storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    const me = await requireAdmin(ctx);
    checkKey(args.key);
    const meta = await ctx.db.system.get(args.storageId);
    if (!meta?.contentType?.startsWith("image/")) {
      await ctx.storage.delete(args.storageId);
      throw new ConvexError({ code: "BAD_REQUEST", message: "Please upload a picture (JPG, PNG or WebP)" });
    }
    await upsert(ctx, args.key, { storageId: args.storageId }, me.name ?? me.email ?? "Admin");
    return null;
  },
});

// Puts a field back to the page's built-in wording or picture.
export const reset = mutation({
  args: { key: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const existing = await ctx.db.query("siteContent").withIndex("by_key", (q) => q.eq("key", args.key)).unique();
    if (!existing) return null;
    if (existing.storageId) await ctx.storage.delete(existing.storageId);
    await ctx.db.delete("siteContent", existing._id);
    return null;
  },
});
