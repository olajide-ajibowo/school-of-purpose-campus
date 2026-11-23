import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import { requireAdmin } from "./lib/auth.ts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Used until an admin saves the school's own details.
const FALLBACK_EMAIL = "hello@schoolofpurposeglobal.com";

const contactFields = {
  email: v.string(),
  phone: v.string(),
  whatsapp: v.string(),
  address: v.string(),
  rcNumber: v.string(),
};

// Public: shown on the Contact page and in the site footer.
export const contact = query({
  args: {},
  handler: async (ctx) => {
    const row = await ctx.db.query("schoolSettings").first();
    return {
      email: row?.email || FALLBACK_EMAIL,
      phone: row?.phone ?? "",
      whatsapp: row?.whatsapp ?? "",
      address: row?.address ?? "",
      rcNumber: row?.rcNumber ?? "",
    };
  },
});

export const saveContact = mutation({
  args: contactFields,
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const clean = {
      email: args.email.trim().toLowerCase(),
      phone: args.phone.trim().slice(0, 40),
      whatsapp: args.whatsapp.trim().slice(0, 40),
      address: args.address.trim().slice(0, 300),
      rcNumber: args.rcNumber.trim().toUpperCase().slice(0, 30),
    };
    if (clean.email && !EMAIL.test(clean.email)) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Enter a valid email address" });
    }
    for (const n of [clean.phone, clean.whatsapp]) {
      if (n && !/^\+?[\d\s()-]{7,}$/.test(n)) {
        throw new ConvexError({ code: "BAD_REQUEST", message: "Phone numbers can only use digits, spaces and a leading +" });
      }
    }
    const row = await ctx.db.query("schoolSettings").first();
    if (row) await ctx.db.patch("schoolSettings", row._id, clean);
    else await ctx.db.insert("schoolSettings", clean);
    return null;
  },
});
