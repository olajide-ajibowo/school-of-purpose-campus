import { v } from "convex/values";
import { internalAction, internalMutation } from "../_generated/server";
import { defaultSender, sendEmail } from "../lib/mail";

// Deletes storage files by id. The list is worked out offline from a full
// snapshot export: only files that no table points to (or that only the
// upload undo history points to) are passed in.
export const deleteFiles = internalMutation({
  args: { ids: v.array(v.id("_storage")) },
  handler: async (ctx, { ids }) => {
    let deleted = 0;
    for (const id of ids) {
      const meta = await ctx.db.system.get(id);
      if (!meta) continue;
      await ctx.storage.delete(id);
      deleted++;
    }
    return { deleted };
  },
});

// One plain test email from the school's real sender, to check delivery.
export const testEmail = internalAction({
  args: { to: v.string() },
  handler: async (_ctx, { to }): Promise<string> => {
    const from = defaultSender();
    await sendEmail({ from, to, subject: "School of Purpose: email is working", text: "This is a test from the Virtual Campus. Campus emails are being delivered again." });
    return `sent from ${from}`;
  },
});
