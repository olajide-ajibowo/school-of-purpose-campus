import { ConvexError, v } from "convex/values";
import { action, internalAction, type ActionCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import { providerFor } from "../lib/providers/paystack.ts";
import { isReference, pendingAction, safeReturnOrigin } from "../lib/payments.ts";
import type { SettleResult } from "../lib/paymentFlow.ts";
import { chargeOptionsValidator } from "./records.ts";

const SITE = (process.env.SITE_URL ?? "https://schoolofpurposeglobal.com").replace(/\/$/, "");

const notReady = () =>
  new ConvexError({ code: "NOT_IMPLEMENTED", message: "Online payment is not switched on yet. Please contact the school to pay by bank transfer." });

// "Pay and enrol": works out the fee on the server, opens a Paystack checkout and returns its address.
export const start = action({
  args: { ...chargeOptionsValidator, returnOrigin: v.optional(v.string()) },
  handler: async (ctx, args): Promise<{ authorizationUrl: string; reference: string }> => {
    const provider = providerFor("paystack");
    if (!provider.ready) throw notReady();
    const { returnOrigin, ...options } = args;
    const pending = await ctx.runMutation(internal.payments.records.createPending, options);
    const origin = safeReturnOrigin(returnOrigin, SITE);
    try {
      const { authorizationUrl } = await provider.initialize({
        email: pending.email,
        amount: pending.amount,
        currency: pending.currency,
        reference: pending.reference,
        callbackUrl: `${origin}/payments/callback`,
        metadata: { paymentId: pending.paymentId, userId: pending.userId, offeringId: pending.programmeId, kind: "programme" },
      });
      return { authorizationUrl, reference: pending.reference };
    } catch (e) {
      console.error("Paystack initialize failed", e);
      await ctx.runMutation(internal.payments.records.markFailed, { paymentId: pending.paymentId });
      throw new ConvexError({ code: "EXTERNAL_SERVICE_ERROR", message: "Paystack could not open the payment page. Please try again in a moment." });
    }
  },
});

async function verifyAndSettle(ctx: ActionCtx, reference: string, abandonIfUnpaid: boolean): Promise<SettleResult> {
  const charge = await providerFor("paystack").verify(reference);
  return await ctx.runMutation(internal.payments.records.settle, { reference, charge, abandonIfUnpaid });
}

// The return page: asks Paystack directly. Loading the page alone never opens access.
export const confirm = action({
  args: { reference: v.string() },
  handler: async (ctx, args): Promise<{ result: SettleResult }> => {
    if (!isReference(args.reference)) return { result: "unknown" };
    const mine = await ctx.runQuery(internal.payments.records.ownPayment, { reference: args.reference });
    if (!mine) return { result: "unknown" };
    if (mine.status !== "pending") return { result: mine.status };
    if (!providerFor("paystack").ready) return { result: "pending" };
    try {
      return { result: await verifyAndSettle(ctx, args.reference, false) };
    } catch (e) {
      console.error("Paystack verify failed", e);
      return { result: "pending" };
    }
  },
});

// Webhook follow-up: re-verify with Paystack before anything changes.
export const handleWebhookCharge = internalAction({
  args: { reference: v.string() },
  handler: async (ctx, args): Promise<null> => {
    const known = await ctx.runQuery(internal.payments.records.byReference, { reference: args.reference });
    // A late success can still arrive after checkout was closed as abandoned.
    if (!known || known.status === "success" || known.status === "refunded") return null;
    await verifyAndSettle(ctx, args.reference, false);
    return null;
  },
});

const BATCH = 25;

// Every 15 minutes: check payments still pending after 10 minutes; close them after 24 hours.
export const checkPending = internalAction({
  args: {},
  handler: async (ctx): Promise<null> => {
    if (!providerFor("paystack").ready) return null;
    const before = new Date(Date.now() - 10 * 60_000).toISOString();
    const rows = await ctx.runQuery(internal.payments.records.stalePending, { before, limit: BATCH });
    for (const row of rows) {
      const step = pendingAction(row.createdAt);
      if (step === "wait") continue;
      try {
        await verifyAndSettle(ctx, row.reference, step === "verifyOrAbandon");
      } catch (e) {
        console.error("Pending payment check failed", row.reference, e);
      }
    }
    return null;
  },
});
