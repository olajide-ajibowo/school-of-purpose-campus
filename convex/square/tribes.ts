import { ConvexError, v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { internalMutation, mutation, query } from "../_generated/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { isStaffRole, requireStaff, requireViewer } from "../lib/auth.ts";
import { DEFAULT_TRIBES, matchTribe } from "../lib/tribes.ts";

const MAX_POST = 1000;
const MAX_TRIBES_PER_PERSON = 5;

const nameOf = (u: Doc<"users"> | null) => u?.displayName ?? u?.name ?? "Student";

async function membership(ctx: QueryCtx, tribeId: Id<"tribes">, userId: Id<"users">) {
  return await ctx.db.query("tribeMembers").withIndex("by_tribe_and_user", (q) => q.eq("tribeId", tribeId).eq("userId", userId)).unique();
}

async function activeTribe(ctx: QueryCtx, tribeId: Id<"tribes">) {
  const t = await ctx.db.get("tribes", tribeId);
  if (!t || t.archived) throw new ConvexError({ code: "NOT_FOUND", message: "This tribe is not available" });
  return t;
}

async function autoMatchOn(ctx: QueryCtx, userId: Id<"users">) {
  const pref = await ctx.db.query("tribePrefs").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
  return pref?.autoMatch ?? false;
}

async function matchesFor(ctx: QueryCtx, userId: Id<"users">, tribes: Doc<"tribes">[]) {
  const bp = await ctx.db.query("blueprints").withIndex("by_user", (q) => q.eq("userId", userId)).first();
  if (!bp) return { hasBlueprint: false, matches: [] as { tribeId: Id<"tribes">; words: string[]; score: number }[] };
  const matches = tribes
    .map((t) => ({ tribeId: t._id, ...matchTribe(bp.items, t.keywords) }))
    .filter((m) => m.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);
  return { hasBlueprint: true, matches };
}

async function addMember(ctx: MutationCtx, tribe: Doc<"tribes">, userId: Id<"users">, via: "auto" | "manual") {
  if (await membership(ctx, tribe._id, userId)) return false;
  const mine = await ctx.db.query("tribeMembers").withIndex("by_user", (q) => q.eq("userId", userId)).take(MAX_TRIBES_PER_PERSON + 1);
  if (mine.length >= MAX_TRIBES_PER_PERSON) {
    throw new ConvexError({ code: "BAD_REQUEST", message: `You can be in up to ${MAX_TRIBES_PER_PERSON} tribes. Leave one to join another.` });
  }
  await ctx.db.insert("tribeMembers", { tribeId: tribe._id, userId, via, joinedAt: new Date().toISOString() });
  await ctx.db.patch("tribes", tribe._id, { memberCount: tribe.memberCount + 1 });
  return true;
}

// Every open tribe, whether I'm in it, and (only with my permission) the ones my blueprint points to.
export const overview = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const tribes = await ctx.db.query("tribes").withIndex("by_archived", (q) => q.eq("archived", false)).take(200);
    const mine = await ctx.db.query("tribeMembers").withIndex("by_user", (q) => q.eq("userId", me._id)).take(20);
    const joined = new Set(mine.map((m) => m.tribeId));
    const autoMatch = await autoMatchOn(ctx, me._id);
    const { hasBlueprint, matches } = autoMatch ? await matchesFor(ctx, me._id, tribes) : { hasBlueprint: false, matches: [] };
    return {
      autoMatch,
      hasBlueprint,
      matches,
      tribes: tribes
        .map((t) => ({ _id: t._id, name: t.name, sphere: t.sphere, description: t.description, memberCount: t.memberCount, joined: joined.has(t._id) }))
        .sort((a, b) => a.sphere.localeCompare(b.sphere) || a.name.localeCompare(b.name)),
    };
  },
});

export const setAutoMatch = mutation({
  args: { autoMatch: v.boolean() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const pref = await ctx.db.query("tribePrefs").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    const updatedAt = new Date().toISOString();
    if (pref) await ctx.db.patch("tribePrefs", pref._id, { autoMatch: args.autoMatch, updatedAt });
    else await ctx.db.insert("tribePrefs", { userId: me._id, autoMatch: args.autoMatch, updatedAt });
    return null;
  },
});

export const join = mutation({
  args: { tribeId: v.id("tribes"), via: v.optional(v.union(v.literal("auto"), v.literal("manual"))) },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const tribe = await activeTribe(ctx, args.tribeId);
    await addMember(ctx, tribe, me._id, args.via ?? "manual");
    return null;
  },
});

// Joins every tribe my blueprint matches. Only works when I have switched matching on.
export const joinMatches = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    if (!(await autoMatchOn(ctx, me._id))) throw new ConvexError({ code: "BAD_REQUEST", message: "Switch on blueprint matching first" });
    const tribes = await ctx.db.query("tribes").withIndex("by_archived", (q) => q.eq("archived", false)).take(200);
    const { matches } = await matchesFor(ctx, me._id, tribes);
    let added = 0;
    for (const m of matches) {
      const t = tribes.find((x) => x._id === m.tribeId);
      if (t && (await addMember(ctx, t, me._id, "auto"))) added++;
    }
    return added;
  },
});

export const leave = mutation({
  args: { tribeId: v.id("tribes") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const row = await membership(ctx, args.tribeId, me._id);
    if (!row) return null;
    await ctx.db.delete("tribeMembers", row._id);
    const t = await ctx.db.get("tribes", args.tribeId);
    if (t) await ctx.db.patch("tribes", t._id, { memberCount: Math.max(0, t.memberCount - 1) });
    return null;
  },
});

// A tribe's page: details, whether I'm in, and some members.
export const detail = query({
  args: { tribeId: v.id("tribes") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const t = await ctx.db.get("tribes", args.tribeId);
    if (!t || (t.archived && !isStaffRole(me.role))) return null;
    const rows = await ctx.db.query("tribeMembers").withIndex("by_tribe", (q) => q.eq("tribeId", t._id)).take(60);
    const members = await Promise.all(rows.map(async (r) => ({ userId: r.userId, name: nameOf(await ctx.db.get("users", r.userId)) })));
    const isMember = rows.some((r) => r.userId === me._id) || !!(await membership(ctx, t._id, me._id));
    return { _id: t._id, name: t.name, sphere: t.sphere, description: t.description, memberCount: t.memberCount, isMember, canPost: isMember || isStaffRole(me.role), members };
  },
});

// The tribe's own feed. Members and staff only.
export const feed = query({
  args: { tribeId: v.id("tribes"), paginationOpts: paginationOptsValidator },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const allowed = isStaffRole(me.role) || !!(await membership(ctx, args.tribeId, me._id));
    if (!allowed) return { page: [], isDone: true, continueCursor: "" };
    const result = await ctx.db
      .query("tribePosts")
      .withIndex("by_tribe_and_hidden", (q) => q.eq("tribeId", args.tribeId).eq("hidden", false))
      .order("desc")
      .paginate(args.paginationOpts);
    const page = await Promise.all(
      result.page.map(async (p) => ({
        _id: p._id,
        _creationTime: p._creationTime,
        authorName: nameOf(await ctx.db.get("users", p.authorId)),
        body: p.body,
        mine: p.authorId === me._id,
        canDelete: p.authorId === me._id || isStaffRole(me.role),
      })),
    );
    return { ...result, page };
  },
});

export const post = mutation({
  args: { tribeId: v.id("tribes"), body: v.string() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    await activeTribe(ctx, args.tribeId);
    if (!isStaffRole(me.role) && !(await membership(ctx, args.tribeId, me._id))) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Join this tribe to post in it" });
    }
    const body = args.body.trim();
    if (!body) throw new ConvexError({ code: "BAD_REQUEST", message: "Write something first" });
    if (body.length > MAX_POST) throw new ConvexError({ code: "BAD_REQUEST", message: `Keep it under ${MAX_POST} characters` });
    const recent = await ctx.db.query("tribePosts").withIndex("by_author", (q) => q.eq("authorId", me._id).gt("_creationTime", Date.now() - 60_000)).take(3);
    if (recent.length >= 3) throw new ConvexError({ code: "BAD_REQUEST", message: "You are posting too fast. Please wait a minute." });
    await ctx.db.insert("tribePosts", { tribeId: args.tribeId, authorId: me._id, body, hidden: false });
    return null;
  },
});

export const removePost = mutation({
  args: { postId: v.id("tribePosts") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const p = await ctx.db.get("tribePosts", args.postId);
    if (!p) return null;
    if (p.authorId !== me._id && !isStaffRole(me.role)) throw new ConvexError({ code: "FORBIDDEN", message: "You can only delete your own posts" });
    await ctx.db.patch("tribePosts", p._id, { hidden: true });
    return null;
  },
});

// ---- Staff ----

export const adminList = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const rows = await ctx.db.query("tribes").take(300);
    return rows.sort((a, b) => Number(a.archived) - Number(b.archived) || a.sphere.localeCompare(b.sphere) || a.name.localeCompare(b.name));
  },
});

const tribeFields = { name: v.string(), sphere: v.string(), description: v.string(), keywords: v.array(v.string()) };

function cleanTribe(args: { name: string; sphere: string; description: string; keywords: string[] }) {
  const name = args.name.trim();
  if (!name) throw new ConvexError({ code: "BAD_REQUEST", message: "Give the tribe a name" });
  return {
    name,
    sphere: args.sphere.trim() || "Other",
    description: args.description.trim(),
    keywords: [...new Set(args.keywords.map((k) => k.trim().toLowerCase()).filter(Boolean))].slice(0, 60),
  };
}

export const save = mutation({
  args: { tribeId: v.optional(v.id("tribes")), ...tribeFields },
  handler: async (ctx, { tribeId, ...args }) => {
    await requireStaff(ctx);
    const data = cleanTribe(args);
    if (tribeId) {
      await ctx.db.patch("tribes", tribeId, data);
      return tribeId;
    }
    return await ctx.db.insert("tribes", { ...data, memberCount: 0, archived: false, createdAt: new Date().toISOString() });
  },
});

export const setArchived = mutation({
  args: { tribeId: v.id("tribes"), archived: v.boolean() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    await ctx.db.patch("tribes", args.tribeId, { archived: args.archived });
    return null;
  },
});

async function seed(ctx: MutationCtx) {
  const existing = await ctx.db.query("tribes").take(1);
  if (existing.length > 0) return 0;
  const createdAt = new Date().toISOString();
  for (const t of DEFAULT_TRIBES) await ctx.db.insert("tribes", { ...t, memberCount: 0, archived: false, createdAt });
  return DEFAULT_TRIBES.length;
}

// Adds the ten starter tribes when there are none yet.
export const addStarterTribes = mutation({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return await seed(ctx);
  },
});

export const seedDefaults = internalMutation({ args: {}, handler: async (ctx) => await seed(ctx) });
