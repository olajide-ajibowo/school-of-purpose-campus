// Paying the certificate fee: the programme itself can be free while its certificate carries a fee.
import { ConvexError, v } from "convex/values";
import { action, internalMutation } from "../_generated/server";
import { internal } from "../_generated/api";
import { providerFor } from "../lib/providers/paystack.ts";
import { makeReference, safeReturnOrigin } from "../lib/payments.ts";
import { requireViewer } from "../lib/auth.ts";
import { certificateFeeOf, certificatePayment, isEligible } from "../certificates.ts";
import { currencyValidator } from "./records.ts";

const SITE = (process.env.SITE_URL ?? "https://schoolofpurposeglobal.com").replace(/\/$/, "");

export const createPending = internalMutation({
  args: { programmeId: v.id("programmes"), currency: currencyValidator },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    if (!user.email) throw new ConvexError({ code: "BAD_REQUEST", message: "Your account has no email address, which the receipt needs." });
    const programme = await ctx.db.get("programmes", args.programmeId);
    const fee = programme ? certificateFeeOf(programme) : null;
    if (!programme || !fee) throw new ConvexError({ code: "BAD_REQUEST", message: "This certificate has no fee." });
    if (!(await isEligible(ctx, user._id, args.programmeId))) {
      throw new ConvexError({ code: "FORBIDDEN", message: "Finish the programme first. The certificate fee opens once you are eligible." });
    }
    if (await certificatePayment(ctx, user._id, args.programmeId)) throw new ConvexError({ code: "BAD_REQUEST", message: "You have already paid for this certificate." });
    // Dollar payments only when a dollar fee is set; otherwise naira.
    const currency: "USD" | "NGN" = args.currency === "USD" && fee.usd > 0 ? "USD" : "NGN";
    const amount = currency === "USD" ? fee.usd : fee.ngn;
    if (!(amount > 0)) throw new ConvexError({ code: "BAD_REQUEST", message: "This certificate has no fee in that currency." });
    const reference = makeReference();
    const paymentId = await ctx.db.insert("payments", {
      userId: user._id,
      offeringType: "certificate",
      offeringId: programme._id,
      programmeId: programme._id,
      provider: "paystack",
      reference,
      amount,
      currency,
      status: "pending",
      kind: "oneOff",
      createdAt: new Date().toISOString(),
    });
    return { paymentId, reference, amount, currency, email: user.email, userId: user._id };
  },
});

export const start = action({
  args: { programmeId: v.id("programmes"), currency: currencyValidator, returnOrigin: v.optional(v.string()) },
  handler: async (ctx, args): Promise<{ authorizationUrl: string; reference: string }> => {
    const provider = providerFor("paystack");
    if (!provider.ready) {
      throw new ConvexError({ code: "NOT_IMPLEMENTED", message: "Online payment is not switched on yet. Write to hello@schoolofpurposeglobal.com to pay by bank transfer, and we will issue your certificate." });
    }
    const pending = await ctx.runMutation(internal.payments.certificate.createPending, { programmeId: args.programmeId, currency: args.currency });
    const origin = safeReturnOrigin(args.returnOrigin, SITE);
    try {
      const { authorizationUrl } = await provider.initialize({
        email: pending.email,
        amount: pending.amount,
        currency: pending.currency,
        reference: pending.reference,
        callbackUrl: `${origin}/payments/callback`,
        metadata: { paymentId: pending.paymentId, userId: pending.userId, offeringId: args.programmeId, kind: "certificate" },
      });
      return { authorizationUrl, reference: pending.reference };
    } catch (e) {
      console.error("Paystack initialize failed", e);
      await ctx.runMutation(internal.payments.records.markFailed, { paymentId: pending.paymentId });
      throw new ConvexError({ code: "EXTERNAL_SERVICE_ERROR", message: "The payment page could not open. Please try again in a moment." });
    }
  },
});
