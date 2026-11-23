"use node";

import * as webpush from "web-push";
import { ConvexError, v } from "convex/values";
import { getAuthUserId } from "@convex-dev/auth/server";
import { internal } from "../_generated/api";
import { action, internalAction } from "../_generated/server";

// Standard Web Push (no third party). Needs the VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY secrets.
function configured(): boolean {
  const pub = process.env.VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  if (!pub || !priv) return false;
  webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? "mailto:hello@schoolofpurposeglobal.com", pub, priv);
  return true;
}

export const vapidKey = action({
  args: {},
  handler: async (): Promise<string> => {
    const key = process.env.VAPID_PUBLIC_KEY;
    if (!key) throw new ConvexError({ code: "EXTERNAL_SERVICE_ERROR", message: "Push notifications are unavailable right now" });
    return key;
  },
});

// Signed-in students only, so every device is tied to a real account.
export const subscribe = action({
  args: { subscription: v.string() },
  handler: async (ctx, args): Promise<string> => {
    const userId = await getAuthUserId(ctx);
    if (!userId) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Please sign in first" });
    const sub = JSON.parse(args.subscription) as { endpoint?: unknown; keys?: { p256dh?: unknown; auth?: unknown } };
    if (typeof sub.endpoint !== "string" || !sub.endpoint.startsWith("https://") || typeof sub.keys?.p256dh !== "string" || typeof sub.keys?.auth !== "string") {
      throw new ConvexError({ code: "BAD_REQUEST", message: "This browser sent an unusable subscription" });
    }
    const secret = crypto.randomUUID();
    await ctx.runMutation(internal.push.devices.storeDevice, { secret, userId, subscription: args.subscription });
    return secret;
  },
});

export const unsubscribe = action({
  args: { secret: v.string() },
  handler: async (ctx, args): Promise<null> => {
    await ctx.runMutation(internal.push.devices.removeDevice, { secret: args.secret });
    return null;
  },
});

export const send = internalAction({
  args: { visitorIds: v.array(v.string()), title: v.string(), body: v.string(), url: v.string() },
  handler: async (ctx, args): Promise<null> => {
    if (!configured()) return null;
    const devices = await ctx.runQuery(internal.push.devices.subscriptionsFor, { visitorIds: args.visitorIds });
    const payload = JSON.stringify({ title: args.title, options: { body: args.body, data: { url: args.url } } });
    for (const d of devices) {
      try {
        await webpush.sendNotification(JSON.parse(d.subscription) as webpush.PushSubscription, payload, { urgency: "high", TTL: 60 * 60 * 12 });
      } catch (error) {
        const status = (error as { statusCode?: number }).statusCode;
        // The browser has dropped this subscription; forget the device.
        if (status === 404 || status === 410) await ctx.runMutation(internal.push.devices.removeDevice, { secret: d.secret });
        else console.error("Push send failed", status ?? error);
      }
    }
    return null;
  },
});
