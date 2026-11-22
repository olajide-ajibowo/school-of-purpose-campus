import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { DEFAULT_PRICING, type AccessStatus, type Pricing } from "./pricing.ts";

const DAY_MS = 86_400_000;

// What a new place looks like for a programme's pricing. Free places open at once; others wait for payment or a Pass.
export function startingAccess(pricing: Pricing, now = Date.now()): Pick<Doc<"enrolments">, "accessStatus" | "source" | "paymentDueAt"> {
  if (pricing.accessType === "free") return { accessStatus: "active", source: "free" };
  if (pricing.accessType === "pass") return { accessStatus: "pendingPayment", source: "pass" };
  return { accessStatus: "pendingPayment", source: "paid", paymentDueAt: new Date(now + pricing.paymentDeadlineDays * DAY_MS).toISOString() };
}

// Enrolments made before pricing existed have no access status; they stay open.
export const accessStatusOf = (e: Doc<"enrolments">): AccessStatus => e.accessStatus ?? "active";

export const pricingOf = (p: Doc<"programmes"> | null): Pricing => p?.pricing ?? DEFAULT_PRICING;

// Only the payment side: is this place paid for (or free) right now?
export function accessPaid(e: Doc<"enrolments">, nowIso: string): boolean {
  const s = accessStatusOf(e);
  if (s === "active") return true;
  // A part-paid student keeps access until the overdue part runs past its grace days.
  if (s === "partiallyPaid") return !e.graceUntil || nowIso <= e.graceUntil;
  return false;
}

// Admitted (or finished) and paid up: lessons, exams and the Library open.
export const enrolmentOpens = (e: Doc<"enrolments"> | null | undefined, nowIso: string): boolean =>
  !!e && (e.status === "active" || e.status === "completed") && accessPaid(e, nowIso);

const PASS_GRACE_DAYS_DEFAULT = 3;

// A Campus Pass is good until the admin-set grace days after the paid period ends.
export async function hasActivePass(ctx: QueryCtx | MutationCtx, userId: Id<"users">, now = Date.now()): Promise<boolean> {
  const subs = await ctx.db.query("subscriptions").withIndex("by_user", (q) => q.eq("userId", userId)).take(10);
  if (subs.length === 0) return false;
  const settings = await ctx.db.query("planSettings").first();
  const graceMs = (settings?.graceDays ?? PASS_GRACE_DAYS_DEFAULT) * 86_400_000;
  return subs.some((s) => s.status !== "cancelled" && s.status !== "paused" && new Date(s.currentPeriodEnd).getTime() + graceMs >= now);
}

// The full rule: admitted, and either paid up or covered by an active Campus Pass.
export async function placeOpens(ctx: QueryCtx | MutationCtx, e: Doc<"enrolments"> | null | undefined): Promise<boolean> {
  if (!e || (e.status !== "active" && e.status !== "completed")) return false;
  if (accessPaid(e, new Date().toISOString())) return true;
  if (e.source !== "pass" || accessStatusOf(e) !== "pendingPayment") return false;
  return await hasActivePass(ctx, e.userId);
}

export async function enrolmentsFor(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  return await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", userId)).take(50);
}

// The enrolment that decides access to a programme: an open one first, otherwise the most recent.
export async function enrolmentForProgramme(ctx: QueryCtx | MutationCtx, userId: Id<"users">, programmeId: Id<"programmes">) {
  const rows = (await enrolmentsFor(ctx, userId)).filter((e) => e.programmeId === programmeId);
  for (const e of rows) if (await placeOpens(ctx, e)) return { enrolment: e, open: true };
  return { enrolment: rows[rows.length - 1] ?? null, open: false };
}

export async function hasProgrammeAccess(ctx: QueryCtx | MutationCtx, userId: Id<"users">, programmeId: Id<"programmes">) {
  return (await enrolmentForProgramme(ctx, userId, programmeId)).open;
}

// Any open place at all, used by the Library's "enrolled students" resources.
export async function hasAnyOpenPlace(ctx: QueryCtx | MutationCtx, userId: Id<"users">) {
  for (const e of await enrolmentsFor(ctx, userId)) if (await placeOpens(ctx, e)) return true;
  return false;
}

export type LockKind = "apply" | "pass" | "pay" | "contact";

// Which call to action a locked course shows: apply, get a Pass, pay, or contact the school.
export function lockKind(e: Doc<"enrolments"> | null): LockKind {
  if (!e) return "apply";
  if (e.status === "withdrawn" || e.status === "pending") return "contact";
  const s = accessStatusOf(e);
  if (e.source === "pass" && (s === "pendingPayment" || s === "paused")) return "pass";
  if (s === "pendingPayment" && e.paymentDueAt && e.paymentDueAt < new Date().toISOString()) return "contact";
  if (s === "pendingPayment" || s === "partiallyPaid" || s === "paused") return "pay";
  return "contact";
}

export function lockMessage(e: Doc<"enrolments"> | null): string {
  // Plain words for a student whose lessons are closed.
  if (!e) return "Apply for admission to open this course.";
  if (e.status === "withdrawn" || e.status === "pending") {
    return accessStatusOf(e) === "expired"
      ? "Your reserved place expired because the fee was not paid in time. Contact the school to rejoin."
      : "Your place in this programme is not active. Contact the school if you think this is a mistake.";
  }
  if (accessStatusOf(e) === "pendingPayment" && e.paymentDueAt && e.paymentDueAt < new Date().toISOString()) {
    return "The payment deadline for your reserved place has passed. Contact the school to keep your place.";
  }
  if (e.source === "pass" && accessStatusOf(e) === "pendingPayment") return "This programme is included in the Campus Pass. Get a Pass to open the lessons.";
  switch (accessStatusOf(e)) {
    case "pendingPayment": return "Your place is reserved. Complete your fee payment to open the lessons.";
    case "partiallyPaid": return "A payment part is overdue. Pay it to open the lessons again.";
    case "paused": return "Your access is paused. Renew your Campus Pass or pay what is due to continue. Your work is safe.";
    case "expired": return "Your access has ended. Contact the school to continue.";
    case "revoked": return "Your access to this programme was removed. Contact the school if you think this is a mistake.";
    default: return "This course is not open to you yet.";
  }
}
