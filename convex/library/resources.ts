import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { isStaffRole, requireStaff, requireViewer } from "../lib/auth.ts";
import { hasAnyOpenPlace } from "../lib/access.ts";

const kindValidator = v.union(
  v.literal("pdf"),
  v.literal("ebook"),
  v.literal("note"),
  v.literal("article"),
  v.literal("video"),
  v.literal("audio"),
  v.literal("link"),
);
const accessValidator = v.union(v.literal("members"), v.literal("enrolled"), v.literal("staff"));

type Card = Doc<"resources"> & { bookmarked: boolean; percent: number; lastOpenedAt: string | null; coverUrl: string | null };

export async function hasActiveEnrolment(ctx: QueryCtx, userId: Doc<"users">["_id"]): Promise<boolean> {
  return await hasAnyOpenPlace(ctx, userId);
}

export function canSee(r: Doc<"resources">, staff: boolean, enrolled: boolean): boolean {
  if (staff) return true;
  if (!r.published || r.archived) return false;
  const access = r.access ?? "members";
  if (access === "staff") return false;
  return access === "members" || enrolled;
}

// Library is for signed-in members. Staff also see drafts and archived items.
export const list = query({
  args: {
    search: v.string(),
    kind: v.optional(kindValidator),
    category: v.optional(v.string()),
    onlyBookmarked: v.boolean(),
  },
  handler: async (ctx, args): Promise<Card[]> => {
    const user = await requireViewer(ctx);
    const staff = isStaffRole(user.role);
    const enrolled = staff || (await hasActiveEnrolment(ctx, user._id));
    const all = await ctx.db.query("resources").order("desc").take(300);
    const term = args.search.trim().toLowerCase();
    const rows = all.filter((r) => {
      if (!canSee(r, staff, enrolled)) return false;
      if (args.kind && r.kind !== args.kind) return false;
      if (args.category && r.category !== args.category) return false;
      if (!term) return true;
      return [r.title, r.author ?? "", r.category, r.description].some((f) => f.toLowerCase().includes(term));
    });
    const marks = await ctx.db.query("resourceBookmarks").withIndex("by_user", (q) => q.eq("userId", user._id)).take(500);
    const progress = await ctx.db.query("resourceProgress").withIndex("by_user", (q) => q.eq("userId", user._id)).take(500);
    const markSet = new Set(marks.map((m) => m.resourceId));
    const pct = new Map(progress.map((p) => [p.resourceId, p.percent]));
    const opened = new Map(progress.map((p) => [p.resourceId, p.updatedAt]));
    const cards = await Promise.all(
      rows.map(async (r) => ({
        ...r,
        bookmarked: markSet.has(r._id),
        percent: pct.get(r._id) ?? 0,
        lastOpenedAt: opened.get(r._id) ?? null,
        coverUrl: r.coverStorageId ? await ctx.storage.getUrl(r.coverStorageId) : null,
      })),
    );
    return args.onlyBookmarked ? cards.filter((c) => c.bookmarked) : cards;
  },
});

export const categories = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireViewer(ctx);
    const staff = isStaffRole(user.role);
    const enrolled = staff || (await hasActiveEnrolment(ctx, user._id));
    const all = await ctx.db.query("resources").take(300);
    return [...new Set(all.filter((r) => canSee(r, staff, enrolled)).map((r) => r.category))].sort();
  },
});

// The file link is only handed to members who are allowed to see this resource.
export const openUrl = query({
  args: { resourceId: v.id("resources") },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const staff = isStaffRole(user.role);
    const r = await ctx.db.get("resources", args.resourceId);
    if (!r) return null;
    if (!canSee(r, staff, staff || (await hasActiveEnrolment(ctx, user._id)))) return null;
    if (r.storageId) return await ctx.storage.getUrl(r.storageId);
    return r.url ?? null;
  },
});

export const toggleBookmark = mutation({
  args: { resourceId: v.id("resources") },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const existing = await ctx.db
      .query("resourceBookmarks")
      .withIndex("by_user_and_resource", (q) => q.eq("userId", user._id).eq("resourceId", args.resourceId))
      .unique();
    if (existing) {
      await ctx.db.delete("resourceBookmarks", existing._id);
      return false;
    }
    await ctx.db.insert("resourceBookmarks", { userId: user._id, resourceId: args.resourceId });
    return true;
  },
});

// Called when a member opens a resource, so it shows under Recent resources and Continue reading.
export const markOpened = mutation({
  args: { resourceId: v.id("resources") },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const staff = isStaffRole(user.role);
    const r = await ctx.db.get("resources", args.resourceId);
    if (!r || !canSee(r, staff, staff || (await hasActiveEnrolment(ctx, user._id)))) return null;
    const existing = await ctx.db
      .query("resourceProgress")
      .withIndex("by_user_and_resource", (q) => q.eq("userId", user._id).eq("resourceId", args.resourceId))
      .unique();
    const updatedAt = new Date().toISOString();
    if (existing) await ctx.db.patch("resourceProgress", existing._id, { updatedAt });
    else await ctx.db.insert("resourceProgress", { userId: user._id, resourceId: args.resourceId, percent: 0, updatedAt });
    return null;
  },
});

export const setProgress = mutation({
  args: { resourceId: v.id("resources"), percent: v.number() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const percent = Math.max(0, Math.min(100, Math.round(args.percent)));
    const existing = await ctx.db
      .query("resourceProgress")
      .withIndex("by_user_and_resource", (q) => q.eq("userId", user._id).eq("resourceId", args.resourceId))
      .unique();
    const updatedAt = new Date().toISOString();
    if (existing) await ctx.db.patch("resourceProgress", existing._id, { percent, updatedAt });
    else await ctx.db.insert("resourceProgress", { userId: user._id, resourceId: args.resourceId, percent, updatedAt });
    return null;
  },
});

// ---- Staff management ----

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

const fields = {
  title: v.string(),
  description: v.string(),
  kind: kindValidator,
  category: v.string(),
  author: v.string(),
  access: accessValidator,
  storageId: v.optional(v.id("_storage")),
  coverStorageId: v.optional(v.id("_storage")),
  url: v.optional(v.string()),
  published: v.boolean(),
};

function validate(args: { title: string; url?: string }, hasFile: boolean): void {
  if (!args.title.trim()) throw new ConvexError({ code: "BAD_REQUEST", message: "Title is required" });
  if (!hasFile && !args.url?.trim()) throw new ConvexError({ code: "BAD_REQUEST", message: "Upload a file or add a link" });
  if (args.url?.trim() && !/^https?:\/\//i.test(args.url.trim())) {
    throw new ConvexError({ code: "BAD_REQUEST", message: "Links must start with http:// or https://" });
  }
}

export const create = mutation({
  args: fields,
  handler: async (ctx, args) => {
    const user = await requireStaff(ctx);
    validate(args, !!args.storageId);
    return await ctx.db.insert("resources", {
      ...args,
      title: args.title.trim(),
      category: args.category.trim() || "General",
      author: args.author.trim() || undefined,
      url: args.url?.trim() || undefined,
      createdBy: user._id,
    });
  },
});

// Replacing a file or cover deletes the old one so storage does not fill with orphans.
export const update = mutation({
  args: { resourceId: v.id("resources"), ...fields },
  handler: async (ctx, { resourceId, ...args }) => {
    await requireStaff(ctx);
    const r = await ctx.db.get("resources", resourceId);
    if (!r) throw new ConvexError({ code: "NOT_FOUND", message: "Resource not found" });
    const storageId = args.storageId ?? r.storageId;
    const coverStorageId = args.coverStorageId ?? r.coverStorageId;
    validate(args, !!storageId);
    if (args.storageId && r.storageId && args.storageId !== r.storageId) await ctx.storage.delete(r.storageId);
    if (args.coverStorageId && r.coverStorageId && args.coverStorageId !== r.coverStorageId) await ctx.storage.delete(r.coverStorageId);
    await ctx.db.patch("resources", resourceId, {
      ...args,
      storageId,
      coverStorageId,
      title: args.title.trim(),
      category: args.category.trim() || "General",
      author: args.author.trim() || undefined,
      url: args.url?.trim() || undefined,
    });
    return null;
  },
});

export const setPublished = mutation({
  args: { resourceId: v.id("resources"), published: v.boolean() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    await ctx.db.patch("resources", args.resourceId, { published: args.published });
    return null;
  },
});

export const setArchived = mutation({
  args: { resourceId: v.id("resources"), archived: v.boolean() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    await ctx.db.patch("resources", args.resourceId, { archived: args.archived });
    return null;
  },
});

export const remove = mutation({
  args: { resourceId: v.id("resources") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const r = await ctx.db.get("resources", args.resourceId);
    if (!r) return null;
    if (r.storageId) await ctx.storage.delete(r.storageId);
    if (r.coverStorageId) await ctx.storage.delete(r.coverStorageId);
    const marks = await ctx.db.query("resourceBookmarks").take(2000);
    for (const m of marks) if (m.resourceId === r._id) await ctx.db.delete("resourceBookmarks", m._id);
    await ctx.db.delete("resources", r._id);
    return null;
  },
});
