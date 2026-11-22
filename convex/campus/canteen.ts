import { mutation, query } from "../_generated/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { requireViewer } from "../lib/auth.ts";

// Monday (UTC) of the current week, so pairings reset weekly.
function currentWeekKey(): string {
  const now = new Date();
  const sinceMonday = (now.getUTCDay() + 6) % 7;
  const monday = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - sinceMonday * 86400000;
  return new Date(monday).toISOString().slice(0, 10);
}

async function mySeat(
  ctx: QueryCtx | MutationCtx,
  weekKey: string,
  userId: Doc<"users">["_id"],
): Promise<Doc<"canteenSeats"> | null> {
  return await ctx.db
    .query("canteenSeats")
    .withIndex("by_week_and_user", (q) => q.eq("weekKey", weekKey).eq("userId", userId))
    .first();
}

export const myTable = query({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireViewer(ctx);
    const weekKey = currentWeekKey();
    const seat = await mySeat(ctx, weekKey, viewer._id);
    if (!seat) return { weekKey, status: "none" as const, partnerName: null };
    const partner = seat.partnerId ? await ctx.db.get("users", seat.partnerId) : null;
    return { weekKey, status: seat.status, partnerName: partner?.name ?? partner?.email ?? null };
  },
});

// Joining pairs you instantly with anyone already waiting this week.
export const join = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireViewer(ctx);
    const weekKey = currentWeekKey();
    if (await mySeat(ctx, weekKey, viewer._id)) return null;
    const waiting = await ctx.db
      .query("canteenSeats")
      .withIndex("by_week_and_status", (q) => q.eq("weekKey", weekKey).eq("status", "waiting"))
      .first();
    if (waiting) {
      await ctx.db.patch("canteenSeats", waiting._id, { status: "paired", partnerId: viewer._id });
      await ctx.db.insert("canteenSeats", {
        weekKey,
        userId: viewer._id,
        status: "paired",
        partnerId: waiting.userId,
      });
    } else {
      await ctx.db.insert("canteenSeats", { weekKey, userId: viewer._id, status: "waiting" });
    }
    return null;
  },
});

export const leave = mutation({
  args: {},
  handler: async (ctx) => {
    const viewer = await requireViewer(ctx);
    const weekKey = currentWeekKey();
    const seat = await mySeat(ctx, weekKey, viewer._id);
    if (!seat) return null;
    if (seat.partnerId) {
      const partnerSeat = await mySeat(ctx, weekKey, seat.partnerId);
      if (partnerSeat) {
        await ctx.db.patch("canteenSeats", partnerSeat._id, { status: "waiting", partnerId: undefined });
      }
    }
    await ctx.db.delete("canteenSeats", seat._id);
    return null;
  },
});
