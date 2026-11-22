import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { MutationCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { getViewer, requireViewer } from "../lib/auth.ts";
import { itemStatusValidator } from "../schema.ts";
import { TRACKER, TRACKER_KEYS, itemsDraftedIn, type ItemStatus } from "../lib/journey.ts";
import { codedProgress, hasReached } from "../lib/progressCodes.ts";

const MAX_ITEM_CHARS = 8000;

export function statusOfItem(b: Doc<"blueprints"> | null, key: string): ItemStatus {
  const set = b?.itemStatus?.[key];
  if (set) return set;
  return b?.items[key]?.trim() ? "drafted" : "not_started";
}

async function mine(ctx: MutationCtx, userId: Doc<"users">["_id"]) {
  return await ctx.db.query("blueprints").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
}

function assertEditable(b: Doc<"blueprints"> | null) {
  const s = b?.status ?? "draft";
  if (s === "submitted" || s === "under_review") {
    throw new ConvexError({ code: "FORBIDDEN", message: "Your Blueprint is with a lecturer. You can edit it once it is returned." });
  }
}

// The 13 items with text, status, which course drafts and finalises each, and whether the student has reached it.
export const mineTracker = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const [b, progress] = await Promise.all([
      ctx.db.query("blueprints").withIndex("by_user", (q) => q.eq("userId", user._id)).unique(),
      codedProgress(ctx, user._id),
    ]);
    const items = TRACKER.map((t) => ({
      ...t,
      text: b?.items[t.key] ?? "",
      status: statusOfItem(b, t.key),
      reached: hasReached(progress, t.draftedIn) || Boolean(b?.items[t.key]?.trim()),
    }));
    // "You've finished 2.3. Add your Talent and Spiritual Gift to your blueprint."
    const prompts = progress
      .filter((c) => c.complete)
      .map((c) => ({ code: c.code, keys: itemsDraftedIn(c.code).filter((k) => !b?.items[k]?.trim()) }))
      .filter((p) => p.keys.length > 0);
    return { items, prompts, blueprintStatus: b?.status ?? "draft", updatedAt: b?.updatedAt ?? null };
  },
});

export const saveItem = mutation({
  args: { key: v.string(), text: v.string() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    if (!TRACKER_KEYS.includes(args.key)) throw new ConvexError({ code: "BAD_REQUEST", message: "Unknown blueprint item" });
    if (args.text.length > MAX_ITEM_CHARS) throw new ConvexError({ code: "BAD_REQUEST", message: "That item is too long" });
    const b = await mine(ctx, user._id);
    assertEditable(b);
    const updatedAt = new Date().toISOString();
    const current = statusOfItem(b, args.key);
    // Typing into an empty item marks it Drafted; clearing it resets to Not started.
    const status: ItemStatus = !args.text.trim() ? "not_started" : current === "not_started" ? "drafted" : current;
    if (!b) {
      await ctx.db.insert("blueprints", { userId: user._id, items: { [args.key]: args.text }, itemStatus: { [args.key]: status }, updatedAt, status: "draft", version: 0 });
      return null;
    }
    await ctx.db.patch("blueprints", b._id, {
      items: { ...b.items, [args.key]: args.text },
      itemStatus: { ...b.itemStatus, [args.key]: status },
      updatedAt,
      // Editing an approved Blueprint sends it back to draft, as in Blueprint Studio.
      status: b.status === "approved" ? "draft" : b.status,
    });
    return null;
  },
});

export const setItemStatus = mutation({
  args: { key: v.string(), status: itemStatusValidator },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    if (!TRACKER_KEYS.includes(args.key)) throw new ConvexError({ code: "BAD_REQUEST", message: "Unknown blueprint item" });
    const b = await mine(ctx, user._id);
    assertEditable(b);
    if (args.status !== "not_started" && !b?.items[args.key]?.trim()) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Write something in this item first" });
    }
    if (!b) return null;
    await ctx.db.patch("blueprints", b._id, { itemStatus: { ...b.itemStatus, [args.key]: args.status }, updatedAt: new Date().toISOString() });
    return null;
  },
});
