// Purpose Hour: a live voice room every Sunday at 8pm Lagos time (19:00 UTC), hosted by the owner.
// Each week the next one is created automatically, with two phone reminders:
// "Tonight at 8" at 4pm, and "Starting in 5 minutes" at 7:55pm.
import { v } from "convex/values";
import { internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";
import { audience, sendPush } from "../lib/push.ts";
import { modeOf } from "./engine.ts";

const TITLE = "Purpose Hour";

function nextSunday8pmLagos(from = Date.now()) {
  const d = new Date(from);
  const t = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 19, 0, 0));
  t.setUTCDate(t.getUTCDate() + ((7 - d.getUTCDay()) % 7));
  if (t.getTime() <= from) t.setUTCDate(t.getUTCDate() + 7);
  return t;
}

export const ensureNext = internalMutation({
  args: {},
  handler: async (ctx): Promise<string> => {
    const start = nextSunday8pmLagos();
    const iso = start.toISOString();
    const existing = (await ctx.db.query("audioRooms").withIndex("by_status_and_startsAt", (q) => q.eq("status", "scheduled").eq("startsAt", iso)).take(20)).find((r) => r.title === TITLE);
    if (existing) return `already scheduled ${iso}`;
    const owner = (await ctx.db.query("users").take(20000)).find((u) => u.role === "owner");
    if (!owner) return "no owner";
    const roomId = await ctx.db.insert("audioRooms", {
      title: TITLE, description: "Every Sunday at 8pm Lagos time. Real conversations about purpose, live. Come and listen, or raise your hand to speak.",
      hostId: owner._id, hostName: owner.name?.trim() || "Olajide Ajibowo", status: "scheduled", startsAt: iso, speakerIds: [], createdAt: new Date().toISOString(),
    });
    await ctx.scheduler.runAt(start.getTime() - 4 * 3600_000, internal.engagement.purposeHour.remind, { roomId, kind: "tonight" });
    await ctx.scheduler.runAt(start.getTime() - 5 * 60_000, internal.engagement.purposeHour.remind, { roomId, kind: "soon" });
    return `scheduled ${iso}`;
  },
});

export const remind = internalMutation({
  args: { roomId: v.id("audioRooms"), kind: v.union(v.literal("tonight"), v.literal("soon")) },
  handler: async (ctx, { roomId, kind }) => {
    const room = await ctx.db.get("audioRooms", roomId);
    if (!room || room.status === "ended") return null;
    const mode = await modeOf(ctx);
    if (mode === "off") return null;
    const owners = mode === "test" ? (await ctx.db.query("users").take(20000)).filter((u) => u.role === "owner").map((u) => u._id) : undefined;
    const targets = await audience(ctx, "pushAnnouncements", owners);
    if (kind === "tonight") await sendPush(ctx, targets, "Tonight at 8: Purpose Hour 🎙", `${room.title} with ${room.hostName}, live on Purpose Square. Come and listen.`, `/rooms/${roomId}`);
    else await sendPush(ctx, targets, "Purpose Hour starts in 5 minutes", `${room.hostName} is about to go live. Tap to join.`, `/rooms/${roomId}`);
    return null;
  },
});
