import { ConvexError, v } from "convex/values";
import { query } from "../_generated/server";
import { getViewer } from "../lib/auth.ts";
import { planCharge } from "../lib/paymentFlow.ts";
import { splitInstalments } from "../lib/pricing.ts";
import { isReference } from "../lib/payments.ts";
import { pricingOf } from "../lib/access.ts";
import { chargeOptionsValidator } from "./records.ts";

// What the pay screen shows. Uses the same rules as checkout, so the number shown is the number charged.
export const payOptions = query({
  args: chargeOptionsValidator,
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) return { ok: false as const, message: "Please sign in to pay." };
    try {
      const plan = await planCharge(ctx, user, args.cohortId, args);
      return {
        ok: true as const,
        programmeTitle: plan.programme.title,
        cohortName: plan.cohort.name,
        amount: plan.amount,
        currency: plan.currency,
        lines: plan.lines,
        kind: plan.kind,
        instalmentNumber: plan.instalmentNumber,
        partsTotal: plan.partsTotal,
        planTotal: plan.planTotal,
        schedule: splitInstalments(plan.planTotal, plan.partsTotal),
        maxParts: plan.kind === "instalment" && plan.instalmentNumber > 1 ? plan.partsTotal : plan.maxParts,
        usdAvailable: plan.usdAvailable,
        minimumAmount: plan.minimumAmount,
        payWhatYouCan: plan.minimumAmount !== null,
        paymentDueAt: plan.enrolment?.paymentDueAt ?? null,
        nextPartDueAt: plan.enrolment?.nextPartDueAt ?? null,
        onlineReady: (process.env.PAYSTACK_SECRET_KEY ?? "").trim().length > 0,
      };
    } catch (e) {
      if (e instanceof ConvexError) {
        const data = e.data as { message?: string };
        return { ok: false as const, message: data.message ?? "Payment is not available." };
      }
      throw e;
    }
  },
});

// Which of my cohorts have something to pay right now, for the "Pay" buttons.
export const myDues = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const rows = await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", user._id)).take(20);
    const nowIso = new Date().toISOString();
    const out = [];
    for (const e of rows) {
      const due =
        (e.accessStatus === "pendingPayment" && e.source === "paid" && !(e.paymentDueAt && e.paymentDueAt < nowIso)) ||
        (e.accessStatus === "partiallyPaid" && (e.partsPaid ?? 1) < (e.feeParts ?? 1));
      if (!due) continue;
      const programme = await ctx.db.get("programmes", e.programmeId);
      const nextAmount = e.accessStatus === "partiallyPaid" && e.feeTotal ? (splitInstalments(e.feeTotal, e.feeParts ?? 1)[e.partsPaid ?? 1] ?? null) : null;
      // Full plan for part-paid places: each part's amount, due date and whether it is paid.
      const parts = pricingOf(programme).instalments;
      const schedule =
        e.accessStatus === "partiallyPaid" && e.feeTotal
          ? splitInstalments(e.feeTotal, e.feeParts ?? 1).map((amount, i) => ({
              number: i + 1,
              amount,
              paid: i < (e.partsPaid ?? 0),
              dueAt: i === 0 ? (e.firstPaidAt ?? null) : parts[i] ? new Date(e._creationTime + parts[i].dueAfterDays * 86_400_000).toISOString() : null,
            }))
          : [];
      out.push({
        cohortId: e.cohortId,
        programmeTitle: programme?.title ?? "Programme",
        accessStatus: e.accessStatus,
        dueAt: e.accessStatus === "partiallyPaid" ? (e.nextPartDueAt ?? null) : (e.paymentDueAt ?? null),
        nextAmount,
        currency: e.feeCurrency ?? "NGN",
        partsPaid: e.partsPaid ?? 0,
        feeParts: e.feeParts ?? null,
        schedule,
      });
    }
    return out;
  },
});

export const myPayments = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const rows = await ctx.db.query("payments").withIndex("by_user", (q) => q.eq("userId", user._id)).order("desc").take(50);
    return await Promise.all(
      rows.map(async (p) => {
        const programme = p.programmeId ? await ctx.db.get("programmes", p.programmeId) : null;
        return {
          _id: p._id,
          reference: p.reference,
          programmeTitle: programme?.title ?? "Payment",
          amount: p.amount,
          currency: p.currency,
          status: p.status,
          needsReview: !!p.needsReview,
          provider: p.provider,
          instalmentNumber: p.instalmentNumber ?? null,
          partsTotal: p.partsTotal ?? null,
          createdAt: p.createdAt,
          paidAt: p.paidAt ?? null,
          receiptUrl: p.receiptPdfId ? await ctx.storage.getUrl(p.receiptPdfId) : null,
        };
      }),
    );
  },
});

// Live status for the return page, only for the student's own payment.
export const paymentStatus = query({
  args: { reference: v.string() },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user || !isReference(args.reference)) return null;
    const p = await ctx.db.query("payments").withIndex("by_reference", (q) => q.eq("reference", args.reference)).unique();
    if (!p || p.userId !== user._id) return null;
    const programme = p.programmeId ? await ctx.db.get("programmes", p.programmeId) : null;
    return {
      status: p.status,
      needsReview: !!p.needsReview,
      amount: p.amount,
      currency: p.currency,
      programmeTitle: p.offeringType === "certificate" ? `your ${programme?.title ?? "programme"} certificate` : (programme?.title ?? "your programme"),
      forCertificate: p.offeringType === "certificate",
      receiptUrl: p.receiptPdfId ? await ctx.storage.getUrl(p.receiptPdfId) : null,
      cohortId: p.cohortId ?? null,
    };
  },
});
