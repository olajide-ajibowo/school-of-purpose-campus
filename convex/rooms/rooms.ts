// Purpose Rooms: live audio rooms. The audio itself runs on LiveKit (see ./token.ts); this file
// keeps the list of rooms, who may speak, and raised hands.
import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { isStaffRole, requireViewer, getViewer } from "../lib/auth.ts";

const bad = (message: string) => new ConvexError({ code: "BAD_REQUEST", message });
const nameOf = (u: Doc<"users">) => u.name?.trim() || u.email?.split("@")[0] || "Campus member";

async function isElderOf(ctx: QueryCtx | MutationCtx, userId: Id<"users">, tribeId: Id<"tribes">) {
  const m = await ctx.db.query("tribeMembers").withIndex("by_tribe_and_user", (q) => q.eq("tribeId", tribeId).eq("userId", userId)).unique();
  return { member: !!m, elder: m?.role === "elder" };
}

export async function canEnter(ctx: QueryCtx | MutationCtx, user: Doc<"users">, room: Doc<"audioRooms">) {
  if (isStaffRole(user.role) || !room.tribeId) return true;
  return (await isElderOf(ctx, user._id, room.tribeId)).member;
}

// The host, any staff member, or an elder of the room's tribe can run the room.
export async function canModerate(ctx: QueryCtx | MutationCtx, user: Doc<"users">, room: Doc<"audioRooms">) {
  if (room.hostId === user._id || isStaffRole(user.role)) return true;
  return room.tribeId ? (await isElderOf(ctx, user._id, room.tribeId)).elder : false;
}

async function load(ctx: QueryCtx | MutationCtx, roomId: Id<"audioRooms">) {
  const user = await requireViewer(ctx);
  const room = await ctx.db.get("audioRooms", roomId);
  if (!room || !(await canEnter(ctx, user, room))) throw new ConvexError({ code: "NOT_FOUND", message: "Room not found" });
  return { user, room };
}

const shape = (r: Doc<"audioRooms">, tribeName?: string) => ({
  _id: r._id, title: r.title, description: r.description ?? null, hostName: r.hostName, status: r.status,
  startsAt: r.startsAt, startedAt: r.startedAt ?? null, tribeName: tribeName ?? null, speakers: r.speakerIds.length + 1,
});

// Live now, coming up, and the last few that ended.
export const list = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const live = await ctx.db.query("audioRooms").withIndex("by_status_and_startsAt", (q) => q.eq("status", "live")).take(50);
    const soon = await ctx.db.query("audioRooms").withIndex("by_status_and_startsAt", (q) => q.eq("status", "scheduled")).take(50);
    const ended = await ctx.db.query("audioRooms").withIndex("by_status_and_startsAt", (q) => q.eq("status", "ended")).order("desc").take(6);
    const visible = async (rows: Doc<"audioRooms">[]) => {
      const out = [];
      for (const r of rows) {
        if (!(await canEnter(ctx, user, r))) continue;
        const tribe = r.tribeId ? await ctx.db.get("tribes", r.tribeId) : null;
        out.push(shape(r, tribe?.name));
      }
      return out;
    };
    const isStaff = isStaffRole(user.role);
    const elderOf = isStaff ? [] : (await ctx.db.query("tribeMembers").withIndex("by_user", (q) => q.eq("userId", user._id)).take(20)).filter((m) => m.role === "elder");
    const hostTribes = [];
    for (const m of elderOf) { const t = await ctx.db.get("tribes", m.tribeId); if (t) hostTribes.push({ _id: t._id, name: t.name }); }
    return {
      live: await visible(live),
      upcoming: await visible(soon),
      recent: await visible(ended),
      canHost: isStaff || hostTribes.length > 0,
      isStaff,
      hostTribes,
    };
  },
});

// Just the live count, for the "Live now" badge on Campus Square.
export const liveCount = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return 0;
    const live = await ctx.db.query("audioRooms").withIndex("by_status_and_startsAt", (q) => q.eq("status", "live")).take(50);
    let n = 0;
    for (const r of live) if (await canEnter(ctx, user, r)) n++;
    return n;
  },
});

export const get = query({
  args: { roomId: v.id("audioRooms") },
  handler: async (ctx, { roomId }) => {
    const { user, room } = await load(ctx, roomId);
    const mod = await canModerate(ctx, user, room);
    const hands = await ctx.db.query("audioRoomHands").withIndex("by_room", (q) => q.eq("roomId", roomId)).take(200);
    const tribe = room.tribeId ? await ctx.db.get("tribes", room.tribeId) : null;
    return {
      ...shape(room, tribe?.name),
      hostId: room.hostId,
      speakerIds: room.speakerIds,
      me: user._id,
      canModerate: mod,
      isHost: room.hostId === user._id,
      canSpeak: mod || room.speakerIds.includes(user._id),
      myHandUp: hands.some((h) => h.userId === user._id),
      hands: mod ? hands.map((h) => ({ userId: h.userId, name: h.name, raisedAt: h.raisedAt })) : [],
    };
  },
});

export const create = mutation({
  args: { title: v.string(), description: v.optional(v.string()), startsAt: v.optional(v.string()), tribeId: v.optional(v.id("tribes")) },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const title = args.title.trim();
    if (title.length < 3 || title.length > 100) throw bad("Give the room a title of 3 to 100 characters.");
    if ((args.description ?? "").length > 500) throw bad("Keep the description under 500 characters.");
    if (args.tribeId) {
      if (!isStaffRole(user.role) && !(await isElderOf(ctx, user._id, args.tribeId)).elder) throw new ConvexError({ code: "FORBIDDEN", message: "Only staff and the tribe's elders can host its rooms." });
    } else if (!isStaffRole(user.role)) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Only staff can host campus-wide rooms." });
    }
    const now = new Date().toISOString();
    let startsAt = now;
    if (args.startsAt) {
      const ms = Date.parse(args.startsAt);
      if (Number.isNaN(ms)) throw bad("That start time is not valid.");
      startsAt = new Date(ms).toISOString();
    }
    const scheduled = Date.parse(startsAt) > Date.now() + 60_000;
    return await ctx.db.insert("audioRooms", {
      title, description: args.description?.trim() || undefined, hostId: user._id, hostName: nameOf(user), tribeId: args.tribeId,
      status: scheduled ? "scheduled" : "live", startsAt, startedAt: scheduled ? undefined : now, speakerIds: [], createdAt: now,
    });
  },
});

export const start = mutation({
  args: { roomId: v.id("audioRooms") },
  handler: async (ctx, { roomId }) => {
    const { user, room } = await load(ctx, roomId);
    if (!(await canModerate(ctx, user, room))) throw new ConvexError({ code: "FORBIDDEN", message: "Only the host can start this room." });
    if (room.status !== "scheduled") return null;
    await ctx.db.patch("audioRooms", roomId, { status: "live", startedAt: new Date().toISOString() });
    return null;
  },
});

export const endRecord = internalMutation({
  args: { roomId: v.id("audioRooms") },
  handler: async (ctx, { roomId }) => {
    await ctx.db.patch("audioRooms", roomId, { status: "ended", endedAt: new Date().toISOString(), speakerIds: [] });
    for (const h of await ctx.db.query("audioRoomHands").withIndex("by_room", (q) => q.eq("roomId", roomId)).take(500)) await ctx.db.delete("audioRoomHands", h._id);
    return null;
  },
});

export const raiseHand = mutation({
  args: { roomId: v.id("audioRooms"), up: v.boolean() },
  handler: async (ctx, { roomId, up }) => {
    const { user, room } = await load(ctx, roomId);
    if (room.status !== "live") throw bad("This room is not live.");
    const mine = await ctx.db.query("audioRoomHands").withIndex("by_room_and_user", (q) => q.eq("roomId", roomId).eq("userId", user._id)).unique();
    if (up && !mine) await ctx.db.insert("audioRoomHands", { roomId, userId: user._id, name: nameOf(user), raisedAt: new Date().toISOString() });
    if (!up && mine) await ctx.db.delete("audioRoomHands", mine._id);
    return null;
  },
});

// Used by the token action: may this person join, and may they speak?
export const accessForToken = internalQuery({
  args: { roomId: v.id("audioRooms") },
  handler: async (ctx, { roomId }) => {
    const { user, room } = await load(ctx, roomId);
    if (room.status !== "live") throw bad(room.status === "ended" ? "This room has ended." : "This room has not started yet.");
    const mod = await canModerate(ctx, user, room);
    return { userId: user._id as string, name: nameOf(user), canSpeak: mod || room.speakerIds.includes(user._id), canModerate: mod, roomName: `purpose-room-${roomId}` };
  },
});

export const moderatorCheck = internalQuery({
  args: { roomId: v.id("audioRooms") },
  handler: async (ctx, { roomId }) => {
    const { user, room } = await load(ctx, roomId);
    if (!(await canModerate(ctx, user, room))) throw new ConvexError({ code: "FORBIDDEN", message: "Only the host can do that." });
    return { roomName: `purpose-room-${roomId}` };
  },
});

// Only the person who started the room can end it.
export const hostCheck = internalQuery({
  args: { roomId: v.id("audioRooms") },
  handler: async (ctx, { roomId }) => {
    const { user, room } = await load(ctx, roomId);
    if (room.hostId !== user._id) throw new ConvexError({ code: "FORBIDDEN", message: "Only the host can end this room." });
    return { roomName: `purpose-room-${roomId}` };
  },
});

export const recordJoin = internalMutation({
  args: { roomId: v.id("audioRooms"), userId: v.id("users") },
  handler: async (ctx, args) => {
    await ctx.db.insert("audioRoomJoins", { ...args, joinedAt: new Date().toISOString() });
    return null;
  },
});

// Host brings someone on stage, or back to the audience.
export const setSpeakerRecord = internalMutation({
  args: { roomId: v.id("audioRooms"), userId: v.id("users"), speak: v.boolean() },
  handler: async (ctx, { roomId, userId, speak }) => {
    const room = await ctx.db.get("audioRooms", roomId);
    if (!room) return null;
    const ids = room.speakerIds.filter((id) => id !== userId);
    if (speak) ids.push(userId);
    await ctx.db.patch("audioRooms", roomId, { speakerIds: ids.slice(0, 20) });
    const hand = await ctx.db.query("audioRoomHands").withIndex("by_room_and_user", (q) => q.eq("roomId", roomId).eq("userId", userId)).unique();
    if (hand) await ctx.db.delete("audioRoomHands", hand._id);
    return null;
  },
});
