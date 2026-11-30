// One-off: moves an intake's dates (used to set the January 2027 cohort to start on 21 January).
import { v } from "convex/values";
import { internalMutation } from "../_generated/server.js";

export const shiftJanuary = internalMutation({
  args: { startDate: v.string() },
  handler: async (ctx, args) => {
    const rows = (await ctx.db.query("cohorts").take(200)).filter((c) => c.startDate.startsWith("2027-01"));
    const out = [];
    for (const c of rows) {
      const shift = Date.parse(args.startDate) - Date.parse(c.startDate);
      const endDate = new Date(Date.parse(c.endDate) + shift).toISOString().slice(0, c.endDate.length);
      const startDate = c.startDate.length > 10 ? new Date(Date.parse(args.startDate)).toISOString() : args.startDate;
      await ctx.db.patch("cohorts", c._id, { startDate, endDate });
      out.push({ name: c.name, from: `${c.startDate} to ${c.endDate}`, to: `${startDate} to ${endDate}` });
    }
    return out;
  },
});
