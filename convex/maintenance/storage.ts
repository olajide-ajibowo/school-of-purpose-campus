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

// Reads Resend's own records for recent emails whose subject contains `match`
// and counts them by delivery status (delivered, bounced, etc.). Read-only.
export const deliveryReport = internalAction({
  args: { match: v.string(), to: v.optional(v.string()) },
  handler: async (_ctx, { match, to }) => {
    const key = process.env.RESEND_API_KEY;
    if (!key) throw new Error("RESEND_API_KEY is not set");
    const res = await fetch("https://api.resend.com/emails?limit=100", {
      headers: { Authorization: `Bearer ${key}` },
    });
    if (!res.ok) return `Resend error ${res.status}: ${(await res.text()).slice(0, 200)}`;
    const body = (await res.json()) as { data: { subject: string; to: string[]; last_event?: string; created_at: string }[] };
    const hits = body.data.filter((e) => e.subject.includes(match) && (!to || e.to.some((t) => t.toLowerCase() === to.toLowerCase())));
    const counts: Record<string, number> = {};
    for (const e of hits) counts[e.last_event ?? "unknown"] = (counts[e.last_event ?? "unknown"] ?? 0) + 1;
    return `${hits.length} emails matched: ${JSON.stringify(counts)}`;
  },
});
