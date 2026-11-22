import { v, type Infer } from "convex/values";
import type { MutationCtx, QueryCtx } from "../_generated/server";

// School-wide Campus Pass prices and rules, editable by admins. Money in kobo.
export const planSettingsValidator = v.object({
  monthlyNgn: v.number(),
  termNgn: v.number(),
  annualNgn: v.number(),
  // Days a lapsed Pass keeps working after the paid period ends.
  graceDays: v.number(),
  bowoFreePerMonth: v.number(),
  bowoPassPerDay: v.number(),
  foundingCap: v.number(),
  foundingLockMonths: v.number(),
  // Paid months in a row before a certificate can be claimed (Term and Annual count as 3).
  certificateMinMonths: v.number(),
});
export type PlanSettings = Infer<typeof planSettingsValidator>;

export const DEFAULT_PLAN_SETTINGS: PlanSettings = {
  monthlyNgn: 500_000,
  termNgn: 1_350_000,
  annualNgn: 5_000_000,
  graceDays: 3,
  bowoFreePerMonth: 10,
  bowoPassPerDay: 30,
  foundingCap: 200,
  foundingLockMonths: 12,
  certificateMinMonths: 3,
};

export async function getPlanSettings(ctx: QueryCtx | MutationCtx): Promise<PlanSettings> {
  const row = await ctx.db.query("planSettings").first();
  if (!row) return DEFAULT_PLAN_SETTINGS;
  const { _id, _creationTime, ...saved } = row;
  void _id;
  void _creationTime;
  return { ...DEFAULT_PLAN_SETTINGS, ...saved };
}

// Returns a reason the settings cannot be saved, or null when they are fine.
export function planSettingsProblem(s: PlanSettings): string | null {
  const whole = (n: number, min: number, max: number) => Number.isInteger(n) && n >= min && n <= max;
  if (![s.monthlyNgn, s.termNgn, s.annualNgn].every((n) => whole(n, 10_000, 1_000_000_000))) return "Each Pass price must be at least ₦100.";
  if (s.termNgn <= s.monthlyNgn || s.annualNgn <= s.termNgn) return "The Term price should be more than Monthly, and Annual more than Term.";
  if (!whole(s.graceDays, 0, 30)) return "Grace days must be 0 to 30.";
  if (!whole(s.bowoFreePerMonth, 0, 1000)) return "The free BOWO allowance must be 0 to 1,000 messages a month.";
  if (!whole(s.bowoPassPerDay, 1, 1000)) return "The Pass BOWO allowance must be 1 to 1,000 messages a day.";
  if (!whole(s.foundingCap, 0, 10_000)) return "The founding-member places must be 0 to 10,000.";
  if (!whole(s.foundingLockMonths, 1, 60)) return "The price lock must be 1 to 60 months.";
  if (!whole(s.certificateMinMonths, 0, 24)) return "Paid months for a certificate must be 0 to 24.";
  return null;
}

// First day of the calendar quarter containing the date, used for "this term" totals.
export function quarterStart(d: Date): Date {
  return new Date(d.getFullYear(), Math.floor(d.getMonth() / 3) * 3, 1);
}
