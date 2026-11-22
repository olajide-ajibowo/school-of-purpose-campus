import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { providerFor } from "./lib/providers/paystack.ts";
import { isReference } from "./lib/payments.ts";
import { auth } from "./auth.ts";

const http = httpRouter();

// Sign-in endpoints (token refresh and key discovery).
auth.addHttpRoutes(http);

// Paystack tells us about payments here. Only signed messages are accepted, and every
// success is checked again with Paystack before any access opens.
http.route({
  path: "/paystack/webhook",
  method: "POST",
  handler: httpAction(async (ctx, request) => {
    const raw = await request.text(); // sign the raw body, never a re-serialised one
    const ok = await providerFor("paystack").verifySignature(raw, request.headers.get("x-paystack-signature"));
    if (!ok) return new Response("invalid signature", { status: 401 });

    let event: { event?: unknown; data?: { reference?: unknown } } = {};
    try {
      event = JSON.parse(raw) as typeof event;
    } catch {
      return new Response("ok", { status: 200 });
    }
    const reference = event.data?.reference;
    // Subscription events are handled in the Campus Pass stage.
    if (event.event === "charge.success" && typeof reference === "string" && isReference(reference)) {
      await ctx.scheduler.runAfter(0, internal.payments.checkout.handleWebhookCharge, { reference });
    }
    return new Response("ok", { status: 200 });
  }),
});

export default http;
