import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { QueryCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { getViewer, requireAdmin, requireViewer } from "../lib/auth.ts";
import {
  DEFAULT_ROUTINE_PROMPT,
  ROUTINE_SLOTS,
  dayNumber,
  isCalendarDate,
  routineSlotForDay,
  slotLabel,
  slotOrder,
} from "../lib/journey.ts";

const MAX_NOTE = 2000;

async function promptMap(ctx: QueryCtx): Promise<Map<string, string>> {
  const rows = await ctx.db.query("routinePrompts").take(ROUTINE_SLOTS.length + 10);
  return new Map(rows.map((r) => [r.slot, r.prompt]));
}

async function planOf(ctx: QueryCtx, userId: Id<"users">) {
  return await ctx.db.query("routinePlans").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
}

// Consecutive kept check-ins, counting back from the latest one the student could have done.
function streakOf(kept: Map<string, boolean>, dueIndex: number): number {
  let n = 0;
  // Today's slot not done yet does not break the streak.
  let i = kept.has(ROUTINE_SLOTS[dueIndex] ?? "") ? dueIndex : dueIndex - 1;
  for (; i >= 0; i--) {
    if (kept.get(ROUTINE_SLOTS[i]!) !== true) break;
    n++;
  }
  return n;
}

// The student's routine tracker. `today` is the student's local calendar date (YYYY-MM-DD).
export const mine = query({
  args: { today: v.string() },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const plan = await planOf(ctx, user._id);
    if (!plan) return { started: false as const };
    const [prompts, checkins] = await Promise.all([
      promptMap(ctx),
      ctx.db.query("routineCheckins").withIndex("by_user_and_slot", (q) => q.eq("userId", user._id)).take(ROUTINE_SLOTS.length + 5),
    ]);
    const day = dayNumber(plan.startDate, args.today);
    const due = routineSlotForDay(day);
    const dueIndex = due ? slotOrder(due) : day > 0 ? ROUTINE_SLOTS.length - 1 : -1;
    const kept = new Map(checkins.map((c) => [c.slot, c.kept]));
    return {
      started: true as const,
      startDate: plan.startDate,
      day,
      finished: day > 0 && !due,
      due: due ? { slot: due, label: slotLabel(due), prompt: prompts.get(due) ?? DEFAULT_ROUTINE_PROMPT(due), done: kept.has(due) } : null,
      streak: streakOf(kept, dueIndex),
      doneCount: checkins.length,
      total: ROUTINE_SLOTS.length,
      slots: ROUTINE_SLOTS.map((slot, i) => ({
        slot,
        label: slotLabel(slot),
        state: kept.has(slot) ? (kept.get(slot) ? "kept" : "missed") : i < dueIndex ? "skipped" : i === dueIndex ? "due" : "upcoming",
      })),
      recent: checkins
        .sort((a, b) => slotOrder(b.slot) - slotOrder(a.slot))
        .slice(0, 5)
        .map((c) => ({ slot: c.slot, label: slotLabel(c.slot), kept: c.kept, note: c.note })),
    };
  },
});

export const start = mutation({
  args: { startDate: v.string() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    if (!isCalendarDate(args.startDate)) throw new ConvexError({ code: "BAD_REQUEST", message: "Choose a start date" });
    const plan = await planOf(ctx, user._id);
    if (plan) {
      // Restarting keeps old check-ins, so only allow it before any are recorded.
      const any = await ctx.db.query("routineCheckins").withIndex("by_user_and_slot", (q) => q.eq("userId", user._id)).first();
      if (any) throw new ConvexError({ code: "CONFLICT", message: "Your routine has already started" });
      await ctx.db.patch("routinePlans", plan._id, { startDate: args.startDate });
      return null;
    }
    await ctx.db.insert("routinePlans", { userId: user._id, startDate: args.startDate });
    return null;
  },
});

export const checkIn = mutation({
  args: { today: v.string(), kept: v.boolean(), note: v.string() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const plan = await planOf(ctx, user._id);
    if (!plan) throw new ConvexError({ code: "BAD_REQUEST", message: "Start your routine first" });
    if (!isCalendarDate(args.today)) throw new ConvexError({ code: "BAD_REQUEST", message: "Invalid date" });
    // The slot comes from the date, so a student cannot fill future days in advance.
    const slot = routineSlotForDay(dayNumber(plan.startDate, args.today));
    if (!slot) throw new ConvexError({ code: "BAD_REQUEST", message: "There is no check-in due today" });
    const note = args.note.trim().slice(0, MAX_NOTE);
    const existing = await ctx.db
      .query("routineCheckins")
      .withIndex("by_user_and_slot", (q) => q.eq("userId", user._id).eq("slot", slot))
      .unique();
    const at = new Date().toISOString();
    if (existing) await ctx.db.patch("routineCheckins", existing._id, { kept: args.kept, note, at });
    else await ctx.db.insert("routineCheckins", { userId: user._id, slot, kept: args.kept, note, at });
    return null;
  },
});

// ---- Admin prompts ----

export const prompts = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const map = await promptMap(ctx);
    return ROUTINE_SLOTS.map((slot) => ({ slot, label: slotLabel(slot), prompt: map.get(slot) ?? "", fallback: DEFAULT_ROUTINE_PROMPT(slot) }));
  },
});

export const setPrompt = mutation({
  args: { slot: v.string(), prompt: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    if (!ROUTINE_SLOTS.includes(args.slot)) throw new ConvexError({ code: "BAD_REQUEST", message: "Unknown check-in" });
    const prompt = args.prompt.trim().slice(0, MAX_NOTE);
    const row = await ctx.db.query("routinePrompts").withIndex("by_slot", (q) => q.eq("slot", args.slot)).unique();
    if (!prompt) {
      if (row) await ctx.db.delete("routinePrompts", row._id);
    } else if (row) await ctx.db.patch("routinePrompts", row._id, { prompt });
    else await ctx.db.insert("routinePrompts", { slot: args.slot, prompt });
    return null;
  },
});
