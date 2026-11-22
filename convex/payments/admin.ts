import { ConvexError, v } from "convex/values";
import { mutation, query, type QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { requireAdmin } from "../lib/auth.ts";
import { applyToEnrolment } from "../lib/paymentFlow.ts";
import { quarterStart } from "../lib/planSettings.ts";

const statusValidator = v.union(v.literal("pending"), v.literal("success"), v.literal("failed"), v.literal("abandoned"), v.literal("refunded"));
const MAX_ROWS = 300;

async function rowFor(ctx: QueryCtx, p: Doc<"payments">) {
  const user = await ctx.db.get("users", p.userId);
  const programme = p.programmeId ? await ctx.db.get("programmes", p.programmeId) : null;
  return {
    _id: p._id,
    reference: p.reference,
    studentName: user?.displayName || user?.name || user?.email || "Student",
    email: user?.email ?? "",
    programmeId: p.programmeId ?? null,
    programmeTitle: programme?.title ?? "",
    amount: p.amount,
    currency: p.currency,
    status: p.status,
    provider: p.provider,
    kind: p.kind,
    needsReview: !!p.needsReview,
    reviewNote: p.reviewNote ?? null,
    refundNote: p.refundNote ?? null,
    refundedAt: p.refundedAt ?? null,
    instalmentNumber: p.instalmentNumber ?? null,
    partsTotal: p.partsTotal ?? null,
    channel: p.providerData?.channel ?? null,
    createdAt: p.createdAt,
    paidAt: p.paidAt ?? null,
  };
}

// Staff: payments newest first, filtered in the database by status and date range,
// then by provider and programme (the date range keeps that set small).
export const recent = query({
  args: {
    status: v.optional(statusValidator),
    provider: v.optional(v.union(v.literal("paystack"), v.literal("offline"))),
    programmeId: v.optional(v.id("programmes")),
    fromIso: v.optional(v.string()),
    toIso: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const from = args.fromIso ?? "";
    const to = args.toIso ?? "9999";
    const status = args.status;
    const base = status
      ? ctx.db.query("payments").withIndex("by_status_and_createdAt", (q) => q.eq("status", status).gte("createdAt", from).lt("createdAt", to))
      : ctx.db.query("payments").withIndex("by_createdAt", (q) => q.gte("createdAt", from).lt("createdAt", to));
    const filtered = base.filter((q) =>
      q.and(
        args.provider ? q.eq(q.field("provider"), args.provider) : true,
        args.programmeId ? q.eq(q.field("programmeId"), args.programmeId) : true,
      ),
    );
    const rows = await filtered.order("desc").take(MAX_ROWS + 1);
    return {
      rows: await Promise.all(rows.slice(0, MAX_ROWS).map((p) => rowFor(ctx, p))),
      truncated: rows.length > MAX_ROWS,
    };
  },
});

type Totals = { NGN: number; USD: number; count: number };

// Staff: money received this month and this term (calendar quarter), plus Pass subscriber counts.
export const summary = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const termStart = quarterStart(now).toISOString();
    const paid = await ctx.db
      .query("payments")
      .withIndex("by_status_and_createdAt", (q) => q.eq("status", "success").gte("createdAt", termStart))
      .take(5000);
    const month: Totals = { NGN: 0, USD: 0, count: 0 };
    const term: Totals = { NGN: 0, USD: 0, count: 0 };
    for (const p of paid) {
      if (p.needsReview) continue;
      term[p.currency] += p.amount;
      term.count += 1;
      if (p.createdAt >= monthStart) {
        month[p.currency] += p.amount;
        month.count += 1;
      }
    }
    const countStatus = async (s: Doc<"subscriptions">["status"]) =>
      (await ctx.db.query("subscriptions").withIndex("by_status", (q) => q.eq("status", s)).take(1000)).length;
    return {
      month,
      term,
      termStart,
      subscribers: { active: await countStatus("active"), nonRenewing: await countStatus("nonRenewing"), pastDue: await countStatus("pastDue") },
    };
  },
});

// Staff: record a refund made from the Paystack dashboard or bank, and close the lessons it paid for.
// Student work is never deleted.
export const recordRefund = mutation({
  args: { paymentId: v.id("payments"), note: v.string() },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const p = await ctx.db.get("payments", args.paymentId);
    if (!p) throw new ConvexError({ code: "NOT_FOUND", message: "Payment not found" });
    if (p.status !== "success") throw new ConvexError({ code: "BAD_REQUEST", message: "Only a paid payment can be refunded." });
    const note = args.note.trim().slice(0, 300);
    if (note.length < 3) throw new ConvexError({ code: "BAD_REQUEST", message: "Write a short note so there is a record." });
    const nowIso = new Date().toISOString();
    const byName = admin.displayName || admin.name || "Admin";
    await ctx.db.patch("payments", p._id, { status: "refunded", refundedAt: nowIso, refundNote: note, refundedByName: byName });
    if (p.enrolmentId) {
      const e = await ctx.db.get("enrolments", p.enrolmentId);
      if (e) {
        await ctx.db.patch("enrolments", e._id, { accessStatus: "revoked" });
        await ctx.db.insert("accessGrants", {
          enrolmentId: e._id,
          userId: e.userId,
          action: "revoke",
          reason: `Refund ${p.reference}: ${note}`,
          byUserId: admin._id,
          byName,
          createdAt: nowIso,
        });
      }
    }
    return null;
  },
});

export const setup = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const site = (process.env.CONVEX_SITE_URL ?? "").replace(/\/$/, "");
    return {
      secretKeySet: (process.env.PAYSTACK_SECRET_KEY ?? "").trim().length > 0,
      publicKeySet: (process.env.PAYSTACK_PUBLIC_KEY ?? "").trim().length > 0,
      webhookUrl: site ? `${site}/paystack/webhook` : null,
    };
  },
});

// After checking Paystack's dashboard, staff can accept a held payment (opens access) or leave it closed.
export const resolveReview = mutation({
  args: { paymentId: v.id("payments"), accept: v.boolean(), note: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const p = await ctx.db.get("payments", args.paymentId);
    if (!p) throw new ConvexError({ code: "NOT_FOUND", message: "Payment not found" });
    if (!p.needsReview) throw new ConvexError({ code: "BAD_REQUEST", message: "This payment is not waiting for a check." });
    const note = args.note.trim().slice(0, 300);
    if (note.length < 3) throw new ConvexError({ code: "BAD_REQUEST", message: "Write a short note so there is a record." });
    if (!args.accept) {
      await ctx.db.patch("payments", p._id, { needsReview: false, status: p.status === "success" ? "success" : "failed", reviewNote: `Not accepted: ${note}` });
      return null;
    }
    await ctx.db.patch("payments", p._id, { needsReview: false, status: "success", paidAt: p.paidAt ?? new Date().toISOString(), reviewNote: `Accepted: ${note}` });
    const cohortId = p.cohortId;
    const enrolment = p.enrolmentId
      ? await ctx.db.get("enrolments", p.enrolmentId)
      : cohortId
        ? await ctx.db.query("enrolments").withIndex("by_user_and_cohort", (q) => q.eq("userId", p.userId).eq("cohortId", cohortId)).unique()
        : null;
    const fresh = await ctx.db.get("payments", p._id);
    if (enrolment && fresh) await applyToEnrolment(ctx, enrolment, fresh);
    return null;
  },
});
