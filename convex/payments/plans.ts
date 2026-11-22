import { ConvexError } from "convex/values";
import { mutation, query, type QueryCtx } from "../_generated/server";
import { getViewer, requireAdmin } from "../lib/auth.ts";
import { getPlanSettings, planSettingsProblem, planSettingsValidator } from "../lib/planSettings.ts";

// Founding places taken so far. Bounded by the cap, so the read stays small.
async function foundingTaken(ctx: QueryCtx, cap: number): Promise<number> {
  if (cap <= 0) return 0;
  const rows = await ctx.db.query("subscriptions").withIndex("by_foundingMember", (q) => q.eq("foundingMember", true)).take(cap);
  return rows.length;
}

// Public: Campus Pass prices and the founding-member offer for the Pricing section.
export const publicPlans = query({
  args: {},
  handler: async (ctx) => {
    const s = await getPlanSettings(ctx);
    const taken = await foundingTaken(ctx, s.foundingCap);
    return {
      monthlyNgn: s.monthlyNgn,
      termNgn: s.termNgn,
      annualNgn: s.annualNgn,
      bowoFreePerMonth: s.bowoFreePerMonth,
      bowoPassPerDay: s.bowoPassPerDay,
      foundingPlacesLeft: Math.max(0, s.foundingCap - taken),
      foundingLockMonths: s.foundingLockMonths,
      // Card subscriptions switch on in the Campus Pass stage.
      passCheckoutReady: false,
    };
  },
});

// The signed-in student's Campus Pass, if any.
export const myPlan = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const subs = await ctx.db.query("subscriptions").withIndex("by_user", (q) => q.eq("userId", user._id)).order("desc").take(5);
    const current = subs.find((s) => s.status !== "cancelled") ?? subs[0];
    if (!current) return null;
    const s = await getPlanSettings(ctx);
    const graceEnds = new Date(new Date(current.currentPeriodEnd).getTime() + s.graceDays * 86_400_000).toISOString();
    return {
      status: current.status,
      planCode: current.planCode,
      currentPeriodEnd: current.currentPeriodEnd,
      graceEnds,
      foundingMember: current.foundingMember,
      priceLockedUntil: current.priceLockedUntil ?? null,
      consecutivePaidMonths: current.consecutivePaidMonths,
      pausesLeft: Math.max(0, 1 - current.pausesUsedThisYear),
    };
  },
});

export const adminPlanSettings = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const s = await getPlanSettings(ctx);
    return { ...s, foundingTaken: await foundingTaken(ctx, s.foundingCap) };
  },
});

export const savePlanSettings = mutation({
  args: planSettingsValidator,
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const problem = planSettingsProblem(args);
    if (problem) throw new ConvexError({ code: "BAD_REQUEST", message: problem });
    const row = await ctx.db.query("planSettings").first();
    if (row) await ctx.db.patch("planSettings", row._id, args);
    else await ctx.db.insert("planSettings", args);
    return null;
  },
});
