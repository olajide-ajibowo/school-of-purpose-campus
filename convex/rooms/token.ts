"use node";

// LiveKit side of Purpose Rooms: join passes, bringing people on stage, removing someone.
import { ConvexError, v } from "convex/values";
import { AccessToken, RoomServiceClient, TrackSource } from "livekit-server-sdk";
import { action, internalAction } from "../_generated/server";
import { internal } from "../_generated/api";

function liveKitConfig() {
  const raw = (process.env.LIVEKIT_URL ?? "").trim().replace(/\/+$/, "");
  const apiKey = (process.env.LIVEKIT_API_KEY ?? "").trim();
  const apiSecret = (process.env.LIVEKIT_API_SECRET ?? "").trim();
  if (!raw || !apiKey || !apiSecret) throw new ConvexError({ code: "NOT_IMPLEMENTED", message: "Purpose Rooms are not switched on yet. Please ask the school office." });
  const host = raw.replace(/^(wss?|https?):\/\//, "");
  return { wsUrl: `wss://${host}`, httpUrl: `https://${host}`, apiKey, apiSecret };
}

export const join = action({
  args: { roomId: v.id("audioRooms") },
  handler: async (ctx, { roomId }): Promise<{ serverUrl: string; token: string }> => {
    const cfg = liveKitConfig();
    const a = await ctx.runQuery(internal.rooms.rooms.accessForToken, { roomId });
    const at = new AccessToken(cfg.apiKey, cfg.apiSecret, { identity: a.userId, name: a.name, ttl: "4h" });
    at.addGrant({ room: a.roomName, roomJoin: true, canSubscribe: true, canPublish: a.canSpeak, canPublishSources: [TrackSource.MICROPHONE], canPublishData: true, roomAdmin: a.canModerate });
    await ctx.runMutation(internal.rooms.rooms.recordJoin, { roomId, userId: a.userId as never });
    return { serverUrl: cfg.wsUrl, token: await at.toJwt() };
  },
});

export const setSpeaker = action({
  args: { roomId: v.id("audioRooms"), userId: v.id("users"), speak: v.boolean() },
  handler: async (ctx, args): Promise<null> => {
    const cfg = liveKitConfig();
    const { roomName } = await ctx.runQuery(internal.rooms.rooms.moderatorCheck, { roomId: args.roomId });
    await ctx.runMutation(internal.rooms.rooms.setSpeakerRecord, args);
    const svc = new RoomServiceClient(cfg.httpUrl, cfg.apiKey, cfg.apiSecret);
    try {
      await svc.updateParticipant(roomName, args.userId, undefined, { canPublish: args.speak, canSubscribe: true, canPublishData: true });
      if (!args.speak) {
        // Mute them straight away when they go back to the audience.
        const p = await svc.getParticipant(roomName, args.userId);
        for (const t of p.tracks ?? []) await svc.mutePublishedTrack(roomName, args.userId, t.sid, true).catch(() => {});
      }
    } catch { /* not connected right now: the change applies when they next join */ }
    return null;
  },
});

export const remove = action({
  args: { roomId: v.id("audioRooms"), userId: v.id("users") },
  handler: async (ctx, args): Promise<null> => {
    const cfg = liveKitConfig();
    const { roomName } = await ctx.runQuery(internal.rooms.rooms.moderatorCheck, { roomId: args.roomId });
    await ctx.runMutation(internal.rooms.rooms.setSpeakerRecord, { ...args, speak: false });
    await new RoomServiceClient(cfg.httpUrl, cfg.apiKey, cfg.apiSecret).removeParticipant(roomName, args.userId).catch(() => {});
    return null;
  },
});

// When the host ends the room, everyone is disconnected.
export const close = action({
  args: { roomId: v.id("audioRooms") },
  handler: async (ctx, { roomId }): Promise<null> => {
    const { roomName } = await ctx.runQuery(internal.rooms.rooms.moderatorCheck, { roomId });
    await ctx.runMutation(internal.rooms.rooms.endRecord, { roomId });
    try {
      const cfg = liveKitConfig();
      await new RoomServiceClient(cfg.httpUrl, cfg.apiKey, cfg.apiSecret).deleteRoom(roomName);
    } catch { /* room already gone */ }
    return null;
  },
});

// Run from the backend jobs workflow: are the LiveKit keys set and working?
export const health = internalAction({
  args: {},
  handler: async (): Promise<string> => {
    try {
      const cfg = liveKitConfig();
      const rooms = await new RoomServiceClient(cfg.httpUrl, cfg.apiKey, cfg.apiSecret).listRooms();
      return `LiveKit OK at ${cfg.httpUrl}, ${rooms.length} rooms open`;
    } catch (e) {
      return `LiveKit problem: ${e instanceof Error ? e.message : String(e)}`;
    }
  },
});
