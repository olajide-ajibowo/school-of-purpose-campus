import { ConvexError, v } from "convex/values";
import { paginationOptsValidator } from "convex/server";
import { internalMutation, mutation, query } from "../_generated/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { isStaffRole, requireStaff, requireViewer } from "../lib/auth.ts";
import { CIRCLE_SIZE, DEFAULT_TRIBES, defaultChallenge, matchTribe, weekStartOf } from "../lib/tribes.ts";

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

// The lowest-numbered circle in a tribe that still has room.
async function openCircle(ctx: QueryCtx, tribeId: Id<"tribes">): Promise<number> {
  for (let n = 1; n < 500; n++) {
    const inIt = await ctx.db.query("tribeMembers").withIndex("by_tribe_and_circle", (q) => q.eq("tribeId", tribeId).eq("circle", n)).take(CIRCLE_SIZE);
    if (inIt.length < CIRCLE_SIZE) return n;
  }
  return 500;
}

// Staff and the tribe's elders can lead: set challenges and pin posts.
async function canLead(ctx: QueryCtx, me: Doc<"users">, tribeId: Id<"tribes">) {
  if (isStaffRole(me.role)) return true;
  return (await membership(ctx, tribeId, me._id))?.role === "elder";
}

async function addMember(ctx: MutationCtx, tribe: Doc<"tribes">, userId: Id<"users">, via: "auto" | "manual") {
  if (await membership(ctx, tribe._id, userId)) return false;
  const mine = await ctx.db.query("tribeMembers").withIndex("by_user", (q) => q.eq("userId", userId)).take(MAX_TRIBES_PER_PERSON + 1);
  if (mine.length >= MAX_TRIBES_PER_PERSON) {
    throw new ConvexError({ code: "BAD_REQUEST", message: `You can be in up to ${MAX_TRIBES_PER_PERSON} tribes. Leave one to join another.` });
  }
  const circle = await openCircle(ctx, tribe._id);
  await ctx.db.insert("tribeMembers", { tribeId: tribe._id, userId, via, joinedAt: new Date().toISOString(), circle });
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
    const members = await Promise.all(rows.map(async (r) => ({ userId: r.userId, name: nameOf(await ctx.db.get("users", r.userId)), elder: r.role === "elder" })));
    members.sort((a, b) => Number(b.elder) - Number(a.elder));
    const mine = await membership(ctx, t._id, me._id);
    const isMember = !!mine;
    return {
      _id: t._id, name: t.name, sphere: t.sphere, description: t.description, memberCount: t.memberCount,
      isMember, isElder: mine?.role === "elder", canLead: await canLead(ctx, me, t._id), canPost: isMember || isStaffRole(me.role), members,
    };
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
    const lead = await canLead(ctx, me, args.tribeId);
    const page = await Promise.all(result.page.map((p) => postView(ctx, p, me, lead)));
    return { ...result, page };
  },
});

async function postView(ctx: QueryCtx, p: Doc<"tribePosts">, me: Doc<"users">, lead: boolean) {
  const m = await membership(ctx, p.tribeId, p.authorId);
  return {
    _id: p._id,
    _creationTime: p._creationTime,
    authorName: nameOf(await ctx.db.get("users", p.authorId)),
    authorElder: m?.role === "elder",
    body: p.body,
    pinned: p.pinned ?? false,
    mine: p.authorId === me._id,
    canDelete: p.authorId === me._id || isStaffRole(me.role),
    canPin: lead,
  };
}

// Posts an elder or staff member pinned to the top of the tribe.
export const pinned = query({
  args: { tribeId: v.id("tribes") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    if (!isStaffRole(me.role) && !(await membership(ctx, args.tribeId, me._id))) return [];
    const recent = await ctx.db.query("tribePosts").withIndex("by_tribe_and_hidden", (q) => q.eq("tribeId", args.tribeId).eq("hidden", false)).order("desc").take(300);
    const lead = await canLead(ctx, me, args.tribeId);
    return await Promise.all(recent.filter((p) => p.pinned).slice(0, 3).map((p) => postView(ctx, p, me, lead)));
  },
});

export const setPinned = mutation({
  args: { postId: v.id("tribePosts"), pinned: v.boolean() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const p = await ctx.db.get("tribePosts", args.postId);
    if (!p) return null;
    if (!(await canLead(ctx, me, p.tribeId))) throw new ConvexError({ code: "FORBIDDEN", message: "Only elders can pin posts" });
    await ctx.db.patch("tribePosts", p._id, { pinned: args.pinned });
    return null;
  },
});

// ---- Weekly challenge ----

async function challengeFor(ctx: QueryCtx, tribe: Doc<"tribes">, weekStart: string) {
  const set = await ctx.db.query("tribeChallenges").withIndex("by_tribe_and_week", (q) => q.eq("tribeId", tribe._id).eq("weekStart", weekStart)).first();
  if (set) return { title: set.title, detail: set.detail, setByName: set.setByName };
  return { ...defaultChallenge(tribe.sphere, weekStart), setByName: null as string | null };
}

export const week = query({
  args: { tribeId: v.id("tribes") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const t = await ctx.db.get("tribes", args.tribeId);
    if (!t) return null;
    const weekStart = weekStartOf(Date.now());
    const challenge = await challengeFor(ctx, t, weekStart);
    const done = await ctx.db.query("tribeChallengeDone").withIndex("by_tribe_and_week", (q) => q.eq("tribeId", t._id).eq("weekStart", weekStart)).take(1000);
    const recent = await Promise.all(
      done.slice(-8).reverse().map(async (d) => ({ name: nameOf(await ctx.db.get("users", d.userId)), note: d.note ?? null })),
    );
    return { weekStart, challenge, doneCount: done.length, memberCount: t.memberCount, iDone: done.some((d) => d.userId === me._id), recent };
  },
});

export const completeChallenge = mutation({
  args: { tribeId: v.id("tribes"), note: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const t = await activeTribe(ctx, args.tribeId);
    if (!(await membership(ctx, t._id, me._id))) throw new ConvexError({ code: "FORBIDDEN", message: "Join this tribe to take its challenge" });
    const weekStart = weekStartOf(Date.now());
    const existing = await ctx.db.query("tribeChallengeDone").withIndex("by_tribe_week_and_user", (q) => q.eq("tribeId", t._id).eq("weekStart", weekStart).eq("userId", me._id)).unique();
    if (existing) return null;
    const note = args.note?.trim().slice(0, 600) || undefined;
    await ctx.db.insert("tribeChallengeDone", { tribeId: t._id, weekStart, userId: me._id, note });
    if (note) {
      const c = await challengeFor(ctx, t, weekStart);
      await ctx.db.insert("tribePosts", { tribeId: t._id, authorId: me._id, body: `Challenge done: ${c.title}\n${note}`, hidden: false });
    }
    return null;
  },
});

export const setChallenge = mutation({
  args: { tribeId: v.id("tribes"), title: v.string(), detail: v.string() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    if (!(await canLead(ctx, me, args.tribeId))) throw new ConvexError({ code: "FORBIDDEN", message: "Only elders can set the challenge" });
    const title = args.title.trim().slice(0, 120);
    if (!title) throw new ConvexError({ code: "BAD_REQUEST", message: "Give the challenge a title" });
    const weekStart = weekStartOf(Date.now());
    const existing = await ctx.db.query("tribeChallenges").withIndex("by_tribe_and_week", (q) => q.eq("tribeId", args.tribeId).eq("weekStart", weekStart)).first();
    const row = { tribeId: args.tribeId, weekStart, title, detail: args.detail.trim().slice(0, 600), setByName: nameOf(me) };
    if (existing) await ctx.db.replace("tribeChallenges", existing._id, row);
    else await ctx.db.insert("tribeChallenges", row);
    return null;
  },
});

// ---- Accountability circle ----

export const myCircle = query({
  args: { tribeId: v.id("tribes") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const mine = await membership(ctx, args.tribeId, me._id);
    if (!mine?.circle) return null;
    const circle = mine.circle;
    const weekStart = weekStartOf(Date.now());
    const rows = await ctx.db.query("tribeMembers").withIndex("by_tribe_and_circle", (q) => q.eq("tribeId", args.tribeId).eq("circle", circle)).take(CIRCLE_SIZE + 2);
    const checkins = await ctx.db.query("circleCheckins").withIndex("by_circle_and_week", (q) => q.eq("tribeId", args.tribeId).eq("circle", circle).eq("weekStart", weekStart)).take(20);
    const byUser = new Map(checkins.map((c) => [c.userId, c]));
    const members = await Promise.all(rows.map(async (r) => ({
      userId: r.userId,
      name: nameOf(await ctx.db.get("users", r.userId)),
      me: r.userId === me._id,
      elder: r.role === "elder",
      checkIn: byUser.get(r.userId)?.body ?? null,
    })));
    return { circle, weekStart, members };
  },
});

export const checkIn = mutation({
  args: { tribeId: v.id("tribes"), body: v.string() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const mine = await membership(ctx, args.tribeId, me._id);
    if (!mine?.circle) throw new ConvexError({ code: "FORBIDDEN", message: "Join this tribe to check in with a circle" });
    const body = args.body.trim().slice(0, 800);
    if (!body) throw new ConvexError({ code: "BAD_REQUEST", message: "Write a few words first" });
    const weekStart = weekStartOf(Date.now());
    const existing = (await ctx.db.query("circleCheckins").withIndex("by_user_and_week", (q) => q.eq("userId", me._id).eq("weekStart", weekStart)).take(20)).find((c) => c.tribeId === args.tribeId);
    if (existing) await ctx.db.patch("circleCheckins", existing._id, { body });
    else await ctx.db.insert("circleCheckins", { tribeId: args.tribeId, circle: mine.circle, weekStart, userId: me._id, body });
    return null;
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

// Staff: members of one tribe, to choose elders.
export const adminMembers = query({
  args: { tribeId: v.id("tribes") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const rows = await ctx.db.query("tribeMembers").withIndex("by_tribe", (q) => q.eq("tribeId", args.tribeId)).take(500);
    const out = await Promise.all(rows.map(async (r) => ({ userId: r.userId, name: nameOf(await ctx.db.get("users", r.userId)), elder: r.role === "elder", circle: r.circle ?? null })));
    return out.sort((a, b) => Number(b.elder) - Number(a.elder) || a.name.localeCompare(b.name));
  },
});

export const setElder = mutation({
  args: { tribeId: v.id("tribes"), userId: v.id("users"), elder: v.boolean() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const row = await membership(ctx, args.tribeId, args.userId);
    if (!row) throw new ConvexError({ code: "NOT_FOUND", message: "That person is not in this tribe" });
    await ctx.db.patch("tribeMembers", row._id, { role: args.elder ? "elder" : undefined });
    return null;
  },
});

// One-off: puts members who joined before circles existed into circles.
export const assignCircles = internalMutation({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db.query("tribeMembers").take(5000);
    let n = 0;
    for (const r of rows) {
      if (r.circle) continue;
      await ctx.db.patch("tribeMembers", r._id, { circle: await openCircle(ctx, r.tribeId) });
      n++;
    }
    return n;
  },
});
