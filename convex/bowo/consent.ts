import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { Doc } from "../_generated/dataModel.d.ts";
import { getViewer, requireViewer } from "../lib/auth.ts";

// BOWO AI may process sensitive data (faith, personal reflections), so the NDPA needs explicit consent first.
export function requireBowoConsent(user: Doc<"users">) {
  if (!user.bowoConsentAt) {
    throw new ConvexError({ code: "FORBIDDEN", message: "Please agree to how BOWO AI uses your words before you start." });
  }
}

export const status = query({
  args: {},
  handler: async (ctx) => {
    const me = await getViewer(ctx);
    return { consentedAt: me?.bowoConsentAt ?? null };
  },
});

export const accept = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    if (!me.bowoConsentAt) await ctx.db.patch("users", me._id, { bowoConsentAt: new Date().toISOString() });
    return null;
  },
});

// Stops new BOWO AI messages. Past conversations stay until the student deletes them.
export const withdraw = mutation({
  args: { confirm: v.literal(true) },
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    await ctx.db.patch("users", me._id, { bowoConsentAt: undefined });
    return null;
  },
});
