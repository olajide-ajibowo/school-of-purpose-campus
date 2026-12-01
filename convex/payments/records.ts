import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server";
import { requireViewer } from "../lib/auth.ts";
import { makeReference } from "../lib/payments.ts";
import { planCharge, settlePayment } from "../lib/paymentFlow.ts";

export const currencyValidator = v.union(v.literal("NGN"), v.literal("USD"));
export const chargeOptionsValidator = {
  cohortId: v.id("cohorts"),
  currency: currencyValidator,
  parts: v.number(),
  couponCode: v.optional(v.string()),
  chosenAmount: v.optional(v.number()),
};

const verifiedChargeValidator = v.object({
  status: v.union(v.literal("success"), v.literal("failed"), v.literal("abandoned"), v.literal("pending")),
  reference: v.string(),
  amount: v.number(),
  currency: v.string(),
  paidAt: v.optional(v.string()),
  channel: v.optional(v.string()),
  last4: v.optional(v.string()),
  fees: v.optional(v.number()),
});

const HOUR_MS = 3_600_000;

// Step 1 of checkout: the amount comes from the database, never from the browser.
export const createPending = internalMutation({
  args: chargeOptionsValidator,
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    if (!user.email) throw new ConvexError({ code: "BAD_REQUEST", message: "Your account has no email address, which Paystack needs for the receipt." });
    const recent = await ctx.db.query("payments").withIndex("by_user", (q) => q.eq("userId", user._id)).order("desc").take(10);
    const hourAgo = new Date(Date.now() - HOUR_MS).toISOString();
    if (recent.filter((p) => p.status === "pending" && p.createdAt > hourAgo).length >= 5) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "You have started several payments in the last hour. Please wait a little, or finish the one already open." });
    }
    const plan = await planCharge(ctx, user, args.cohortId, args);
    const reference = makeReference();
    const paymentId = await ctx.db.insert("payments", {
      userId: user._id,
      offeringType: "programme",
      offeringId: plan.programme._id,
      programmeId: plan.programme._id,
      cohortId: plan.cohort._id,
      enrolmentId: plan.enrolment?._id,
      provider: "paystack",
      reference,
      amount: plan.amount,
      currency: plan.currency,
      status: "pending",
      kind: plan.kind,
      instalmentNumber: plan.instalmentNumber,
      partsTotal: plan.partsTotal,
      planTotal: plan.planTotal,
      couponCode: plan.couponCode,
      createdAt: new Date().toISOString(),
    });
    return { paymentId, reference, amount: plan.amount, currency: plan.currency, email: user.email, userId: user._id, programmeId: plan.programme._id };
  },
});

// Checkout could not be opened with the provider.
export const markFailed = internalMutation({
  args: { paymentId: v.id("payments") },
  handler: async (ctx, args) => {
    const p = await ctx.db.get("payments", args.paymentId);
    if (p?.status === "pending") await ctx.db.patch("payments", p._id, { status: "failed" });
    return null;
  },
});

export const settle = internalMutation({
  args: { reference: v.string(), charge: v.union(verifiedChargeValidator, v.null()), abandonIfUnpaid: v.boolean() },
  handler: async (ctx, args) => await settlePayment(ctx, args.reference, args.charge, args.abandonIfUnpaid),
});

// The signed-in student's own payment, so the return page can only check their payments.
export const ownPayment = internalQuery({
  args: { reference: v.string() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const p = await ctx.db.query("payments").withIndex("by_reference", (q) => q.eq("reference", args.reference)).unique();
    if (!p || p.userId !== user._id) return null;
    return { status: p.status, provider: p.provider, createdAt: p.createdAt };
  },
});

export const byReference = internalQuery({
  args: { reference: v.string() },
  handler: async (ctx, args) => {
    const p = await ctx.db.query("payments").withIndex("by_reference", (q) => q.eq("reference", args.reference)).unique();
    return p ? { status: p.status, provider: p.provider, createdAt: p.createdAt } : null;
  },
});

// Pending Paystack payments older than `before`, oldest first, a small batch at a time.
export const stalePending = internalQuery({
  args: { before: v.string(), limit: v.number() },
  handler: async (ctx, args) => {
    const rows = await ctx.db
      .query("payments")
      .withIndex("by_status_and_createdAt", (q) => q.eq("status", "pending").lt("createdAt", args.before))
      .take(args.limit);
    return rows.filter((p) => p.provider === "paystack").map((p) => ({ reference: p.reference, createdAt: p.createdAt }));
  },
});

// Everything the receipt needs, in one read.
export const forReceipt = internalQuery({
  args: { paymentId: v.id("payments") },
  handler: async (ctx, args) => {
    const p = await ctx.db.get("payments", args.paymentId);
    if (!p || p.status !== "success") return null;
    const user = await ctx.db.get("users", p.userId);
    const programme = p.programmeId ? await ctx.db.get("programmes", p.programmeId) : null;
    const cohort = p.cohortId ? await ctx.db.get("cohorts", p.cohortId) : null;
    const school = await ctx.db.query("schoolSettings").first();
    return {
      reference: p.reference,
      amount: p.amount,
      currency: p.currency,
      paidAt: p.paidAt ?? p.createdAt,
      kind: p.kind,
      instalmentNumber: p.instalmentNumber ?? null,
      partsTotal: p.partsTotal ?? null,
      planTotal: p.planTotal ?? null,
      couponCode: p.couponCode ?? null,
      channel: p.providerData?.channel ?? null,
      last4: p.providerData?.last4 ?? null,
      studentName: user?.displayName || user?.name || "Student",
      email: user?.email ?? null,
      programmeTitle: p.offeringType === "certificate" ? `Certificate: ${programme?.title ?? "Programme"}` : (programme?.title ?? "Programme"),
      cohortName: cohort?.name ?? null,
      schoolEmail: school?.email || "hello@schoolofpurposeglobal.com",
      schoolAddress: school?.address ?? "",
      rcNumber: school?.rcNumber ?? "",
      alreadyEmailed: !!p.receiptEmailedAt,
      receiptPdfId: p.receiptPdfId ?? null,
    };
  },
});

export const saveReceipt = internalMutation({
  args: { paymentId: v.id("payments"), receiptPdfId: v.optional(v.id("_storage")), emailed: v.boolean() },
  handler: async (ctx, args) => {
    await ctx.db.patch("payments", args.paymentId, {
      ...(args.receiptPdfId ? { receiptPdfId: args.receiptPdfId } : {}),
      ...(args.emailed ? { receiptEmailedAt: new Date().toISOString() } : {}),
    });
    return null;
  },
});
