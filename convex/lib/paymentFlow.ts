import { ConvexError } from "convex/values";
import { issueCertificate } from "../certificates.ts";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { accessStatusOf, hasActivePass, pricingOf } from "./access.ts";
import { couponProblem, isChargeable, quote, splitInstalments, type Currency, type QuoteLine } from "./pricing.ts";
import { accessAfterPart, chargeProblem, type VerifiedCharge } from "./payments.ts";

type Ctx = QueryCtx | MutationCtx;

export type ChargeOptions = { currency: Currency; parts: number; couponCode?: string; chosenAmount?: number };

export type ChargePlan = {
  programme: Doc<"programmes">;
  cohort: Doc<"cohorts">;
  enrolment: Doc<"enrolments"> | null;
  amount: number;
  currency: Currency;
  kind: "oneOff" | "instalment";
  instalmentNumber: number;
  partsTotal: number;
  planTotal: number;
  couponCode?: string;
  lines: QuoteLine[];
  // Pricing facts the pay screen uses to offer choices.
  maxParts: number;
  usdAvailable: boolean;
  minimumAmount: number | null;
};

const refuse = (message: string) => new ConvexError({ code: "BAD_REQUEST", message });
const normaliseCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");

async function successfulPaymentFor(ctx: Ctx, userId: Id<"users">, cohortId: Id<"cohorts">) {
  const rows = await ctx.db.query("payments").withIndex("by_user", (q) => q.eq("userId", userId)).order("desc").take(50);
  return rows.find((p) => p.cohortId === cohortId && p.status === "success") ?? null;
}

// Works out, from the database alone, what this student owes right now for a cohort.
// Throws a plain-words error when they cannot pay (nothing due, deadline passed, not admitted yet...).
export async function planCharge(ctx: Ctx, user: Doc<"users">, cohortId: Id<"cohorts">, o: ChargeOptions): Promise<ChargePlan> {
  const cohort = await ctx.db.get("cohorts", cohortId);
  if (!cohort) throw new ConvexError({ code: "NOT_FOUND", message: "Cohort not found" });
  const programme = await ctx.db.get("programmes", cohort.programmeId);
  if (!programme) throw new ConvexError({ code: "NOT_FOUND", message: "Programme not found" });
  const pricing = pricingOf(programme);
  if (!isChargeable(pricing.accessType)) throw refuse("This programme has no fee to pay.");

  const enrolment = await ctx.db
    .query("enrolments")
    .withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id).eq("cohortId", cohort._id))
    .unique();
  const nowIso = new Date().toISOString();
  const base = {
    programme,
    cohort,
    enrolment,
    maxParts: pricing.accessType === "paid" ? pricing.instalments.length : 1,
    usdAvailable: pricing.priceUsd !== undefined,
    minimumAmount: pricing.accessType === "payWhatYouCan" ? (o.currency === "USD" ? (pricing.priceUsd ?? 0) : (pricing.minimumAmountNgn ?? 0)) : null,
  };

  // A later instalment: the fee was fixed when part 1 was paid.
  if (enrolment && accessStatusOf(enrolment) === "partiallyPaid") {
    const parts = enrolment.feeParts ?? 1;
    const paid = enrolment.partsPaid ?? 1;
    const total = enrolment.feeTotal ?? 0;
    const currency = enrolment.feeCurrency ?? "NGN";
    if (paid >= parts || total <= 0) throw refuse("Your fee is already fully paid.");
    const amount = splitInstalments(total, parts)[paid] ?? 0;
    return { ...base, amount, currency, kind: "instalment", instalmentNumber: paid + 1, partsTotal: parts, planTotal: total, lines: [{ label: `Part ${paid + 1} of ${parts}`, amount }] };
  }

  if (enrolment) {
    const status = accessStatusOf(enrolment);
    if (status === "active") throw refuse("Your fee for this programme is already paid.");
    if (status !== "pendingPayment" || enrolment.source !== "paid") throw refuse("Payment is not open for this place. Contact the school.");
    if (enrolment.paymentDueAt && enrolment.paymentDueAt < nowIso) throw refuse("The payment deadline for this place has passed. Contact the school to keep your place.");
  } else {
    // Paying with the application, before it is approved.
    const app = await ctx.db
      .query("admissionApplications")
      .withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id).eq("cohortId", cohort._id))
      .unique();
    if (!app || app.status === "declined") throw refuse("Fill in the admission form for this cohort first.");
    if (pricing.paymentTiming !== "withApplication") throw refuse("Payment opens once your admission is approved.");
    if (await successfulPaymentFor(ctx, user._id, cohort._id)) throw refuse("You have already paid for this cohort.");
  }

  const parts = Math.min(base.maxParts, Math.max(1, Math.floor(o.parts)));
  if (o.currency === "USD" && !base.usdAvailable) throw refuse("This programme can only be paid in naira.");

  let coupon: Doc<"coupons"> | null = null;
  if (o.couponCode?.trim()) {
    coupon = await ctx.db.query("coupons").withIndex("by_code", (q) => q.eq("code", normaliseCode(o.couponCode ?? ""))).unique();
    if (!coupon) throw refuse("No coupon has that code.");
    const problem = couponProblem(coupon, programme._id, nowIso);
    if (problem) throw refuse(problem);
  }

  const passMember = await hasActivePass(ctx, user._id);
  let q;
  try {
    q = quote(pricing, { nowIso, currency: o.currency, coupon, passMember, chosenAmount: o.chosenAmount });
  } catch (e) {
    throw refuse(e instanceof Error ? e.message : "Could not work out the price.");
  }
  if (q.total < 100) throw refuse("The amount to pay is too small. Contact the school to have access granted instead.");
  const first = splitInstalments(q.total, parts)[0] ?? q.total;
  const lines = parts > 1 ? [...q.lines, { label: `Pay now: part 1 of ${parts}`, amount: first }] : q.lines;
  return {
    ...base,
    amount: first,
    currency: o.currency,
    kind: parts > 1 ? "instalment" : "oneOff",
    instalmentNumber: 1,
    partsTotal: parts,
    planTotal: q.total,
    couponCode: coupon?.code,
    lines,
  };
}

// Opens (or advances) a student's place after a confirmed payment.
export async function applyToEnrolment(ctx: MutationCtx, e: Doc<"enrolments">, p: Doc<"payments">): Promise<void> {
  const programme = await ctx.db.get("programmes", e.programmeId);
  const schedule = pricingOf(programme).instalments;
  const parts = p.partsTotal ?? e.feeParts ?? 1;
  const paid = p.kind === "oneOff" ? parts : (p.instalmentNumber ?? (e.partsPaid ?? 0) + 1);
  await ctx.db.patch("enrolments", e._id, {
    ...accessAfterPart(paid, parts, schedule, e._creationTime),
    source: "paid",
    feeTotal: e.feeTotal ?? p.planTotal ?? p.amount,
    feeCurrency: e.feeCurrency ?? p.currency,
    feeParts: parts,
    firstPaidAt: e.firstPaidAt ?? p.paidAt,
    // A place released after a missed deadline comes back once paid.
    status: e.status === "withdrawn" ? "active" : e.status,
  });
  if (p.enrolmentId !== e._id) await ctx.db.patch("payments", p._id, { enrolmentId: e._id });
}

// Payments made with the application are applied when the place is created on approval.
export async function applyEarlierPayments(ctx: MutationCtx, e: Doc<"enrolments">): Promise<void> {
  const rows = await ctx.db.query("payments").withIndex("by_user", (q) => q.eq("userId", e.userId)).order("desc").take(50);
  for (const p of rows) {
    if (p.cohortId === e.cohortId && p.status === "success" && !p.enrolmentId && !p.needsReview) {
      await applyToEnrolment(ctx, e, p);
      return;
    }
  }
}

export type SettleResult = "success" | "pending" | "failed" | "abandoned" | "refunded" | "review" | "unknown";

// The single place a provider's answer turns into access. Safe to call many times for the same reference.
export async function settlePayment(ctx: MutationCtx, reference: string, charge: VerifiedCharge | null, abandonIfUnpaid: boolean): Promise<SettleResult> {
  const p = await ctx.db.query("payments").withIndex("by_reference", (q) => q.eq("reference", reference)).unique();
  if (!p) return "unknown";
  if (p.status === "success" || p.status === "refunded") return p.status;
  if (p.needsReview) return "review";

  if (!charge || charge.status === "pending") {
    if (!abandonIfUnpaid) return "pending";
    await ctx.db.patch("payments", p._id, { status: "abandoned" });
    return "abandoned";
  }
  if (charge.status === "failed" || charge.status === "abandoned") {
    // Paystack reports "abandoned" while checkout is still open, so only close it after the waiting time.
    if (charge.status === "abandoned" && !abandonIfUnpaid) return "pending";
    await ctx.db.patch("payments", p._id, { status: charge.status });
    return charge.status;
  }

  const providerData = { reference: charge.reference, channel: charge.channel, last4: charge.last4, paidAt: charge.paidAt, fees: charge.fees };
  const problem = chargeProblem({ reference: p.reference, amount: p.amount, currency: p.currency }, charge);
  if (problem) {
    await ctx.db.patch("payments", p._id, { needsReview: true, reviewNote: problem, providerData });
    return "review";
  }

  const paidAt = charge.paidAt ?? new Date().toISOString();
  // A certificate fee: record it and issue the certificate straight away.
  if (p.offeringType === "certificate") {
    await ctx.db.patch("payments", p._id, { status: "success", paidAt, providerData });
    const user = await ctx.db.get("users", p.userId);
    if (user && p.programmeId) await issueCertificate(ctx, user, p.programmeId, p._id);
    await ctx.scheduler.runAfter(0, internal.emails.receipt.send, { paymentId: p._id });
    return "success";
  }
  const cohortId = p.cohortId;
  const enrolment = p.enrolmentId
    ? await ctx.db.get("enrolments", p.enrolmentId)
    : cohortId
      ? await ctx.db.query("enrolments").withIndex("by_user_and_cohort", (q) => q.eq("userId", p.userId).eq("cohortId", cohortId)).unique()
      : null;

  // Two checkouts paid for the same thing: keep the money on record and let staff refund.
  const duplicate = enrolment && accessStatusOf(enrolment) === "active" && enrolment.source === "paid";
  await ctx.db.patch("payments", p._id, {
    status: "success",
    paidAt,
    providerData,
    ...(duplicate ? { needsReview: true, reviewNote: "This place was already paid for. A refund may be due." } : {}),
  });
  if (p.couponCode && (p.instalmentNumber ?? 1) === 1) {
    const coupon = await ctx.db.query("coupons").withIndex("by_code", (q) => q.eq("code", p.couponCode ?? "")).unique();
    if (coupon) await ctx.db.patch("coupons", coupon._id, { uses: coupon.uses + 1 });
  }
  const fresh = await ctx.db.get("payments", p._id);
  if (enrolment && fresh && !duplicate) await applyToEnrolment(ctx, enrolment, fresh);
  await ctx.scheduler.runAfter(0, internal.emails.receipt.send, { paymentId: p._id });
  return "success";
}
