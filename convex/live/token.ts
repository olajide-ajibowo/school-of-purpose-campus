"use node";

import { ConvexError, v } from "convex/values";
import { AccessToken, RoomServiceClient } from "livekit-server-sdk";
import { action } from "../_generated/server";
import { internal } from "../_generated/api";

type JoinTicket = { serverUrl: string; token: string; isStaff: boolean };
type Health = { ok: true; activeRooms: number } | { ok: false; problem: string };

// Accepts the address however it was pasted (wss://, https:// or bare host, with stray spaces or slashes).
function liveKitConfig() {
  const raw = (process.env.LIVEKIT_URL ?? "").trim().replace(/\/+$/, "");
  const apiKey = (process.env.LIVEKIT_API_KEY ?? "").trim();
  const apiSecret = (process.env.LIVEKIT_API_SECRET ?? "").trim();
  if (!raw || !apiKey || !apiSecret) return null;
  const host = raw.replace(/^(wss?|https?):\/\//, "");
  return { wsUrl: `wss://${host}`, httpUrl: `https://${host}`, apiKey, apiSecret };
}

// Lets staff confirm the keys work before a real class.
export const checkConnection = action({
  args: {},
  handler: async (ctx): Promise<Health> => {
    await ctx.runQuery(internal.live.classroom.staffCheck, {});
    const cfg = liveKitConfig();
    if (!cfg) return { ok: false, problem: "The LIVEKIT_URL, LIVEKIT_API_KEY and LIVEKIT_API_SECRET secrets are not all added yet." };
    try {
      const rooms = await new RoomServiceClient(cfg.httpUrl, cfg.apiKey, cfg.apiSecret).listRooms();
      return { ok: true, activeRooms: rooms.length };
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      const auth = /401|403|unauthori|invalid/i.test(msg);
      return { ok: false, problem: auth ? "LiveKit rejected the keys. Copy the API key and secret again from the same LiveKit project." : "Could not reach LiveKit. Check that LIVEKIT_URL matches your project address." };
    }
  },
});

// Issues a short-lived LiveKit pass for one class room after checking the student may attend.
export const joinTicket = action({
  args: {
    sessionId: v.id("sessions"),
    mode: v.union(v.literal("camera"), v.literal("avatar"), v.literal("audio")),
  },
  handler: async (ctx, args): Promise<JoinTicket> => {
    const cfg = liveKitConfig();
    if (!cfg) {
      throw new ConvexError({ code: "NOT_IMPLEMENTED", message: "The live classroom is not switched on yet. Please ask the school office." });
    }
    const access = await ctx.runQuery(internal.live.classroom.accessForToken, { sessionId: args.sessionId });
    if (!access.isStaff && access.window === "early") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "The classroom opens 15 minutes before the class starts." });
    }
    if (!access.isStaff && access.window === "ended") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "This class has ended. Watch the recording if one is available." });
    }

    const at = new AccessToken(cfg.apiKey, cfg.apiSecret, {
      identity: access.userId,
      name: access.name,
      ttl: "4h",
      attributes: { role: access.isStaff ? "lecturer" : "student", mode: args.mode },
    });
    at.addGrant({
      room: access.roomName,
      roomJoin: true,
      canSubscribe: true,
      canPublish: true,
      canPublishData: true,
      // Needed so a student can raise and lower their own hand.
      canUpdateOwnMetadata: true,
      roomAdmin: access.isStaff,
    });
    const token = await at.toJwt();
    await ctx.runMutation(internal.live.sessions.recordJoin, { sessionId: args.sessionId, userId: access.userId, mode: args.mode });
    return { serverUrl: cfg.wsUrl, token, isStaff: access.isStaff };
  },
});
