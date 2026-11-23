"use node";

import escapeHtml from "escape-html";
import { defaultSender, sendEmail } from "../lib/mail.ts";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalAction } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { buildReceipt, receiptRows } from "../lib/receiptPdf.ts";
import { formatMoney } from "../lib/pricing.ts";

const SITE = (process.env.SITE_URL ?? "https://schoolofpurposeglobal.com").replace(/\/$/, "");
const FROM = defaultSender();

async function logoDataUrl(): Promise<string | null> {
  try {
    const res = await fetch(`${SITE}/brand/logo-mark.png`);
    if (!res.ok) return null;
    return `data:${res.headers.get("content-type") ?? "image/png"};base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
  } catch {
    return null;
  }
}

// Builds the PDF receipt once, keeps it for download, and emails it once.
export const send = internalAction({
  args: { paymentId: v.id("payments") },
  handler: async (ctx, args): Promise<null> => {
    const r = await ctx.runQuery(internal.payments.records.forReceipt, { paymentId: args.paymentId });
    if (!r || r.alreadyEmailed) return null;
    const data = { ...r, logo: await logoDataUrl() };
    const pdf = buildReceipt(data);
    let receiptPdfId: Id<"_storage"> | undefined;
    if (!r.receiptPdfId) receiptPdfId = await ctx.storage.store(new Blob([pdf], { type: "application/pdf" }));
    if (!r.email) {
      await ctx.runMutation(internal.payments.records.saveReceipt, { paymentId: args.paymentId, receiptPdfId, emailed: false });
      return null;
    }
    const amount = formatMoney(r.amount, r.currency);
    const rows = receiptRows(data).map(([k, val]) => `<tr><td style="padding:6px 0;color:#6b5a80">${escapeHtml(k)}</td><td style="padding:6px 0;font-weight:bold">${escapeHtml(val)}</td></tr>`).join("");
    try {
      await sendEmail({
        from: FROM,
        to: r.email,
        reply_to: r.schoolEmail,
        subject: `Payment received: ${amount} for ${r.programmeTitle}`,
        text: `Dear ${r.studentName},\n\nThank you. We have received your payment of ${amount} for ${r.programmeTitle}.\n\nReference: ${r.reference}\n\nYour receipt is attached. You can also download it from My payments on the Virtual Campus: ${SITE}/payments\n\nThe School of Purpose Global Ltd`,
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#2a1740">
          <h2 style="color:#4b1d7a;margin:0 0 12px">Payment received</h2>
          <p>Dear ${escapeHtml(r.studentName)},</p>
          <p>Thank you. We have received your payment of <strong>${escapeHtml(amount)}</strong>.</p>
          <table style="width:100%;border-collapse:collapse;font-size:14px">${rows}</table>
          <p style="margin-top:18px"><a href="${SITE}/payments" style="background:#4b1d7a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">See my payments</a></p>
          <p style="font-size:12px;color:#6b5a80">Your PDF receipt is attached. The School of Purpose Global Ltd${r.rcNumber ? `, RC ${escapeHtml(r.rcNumber)}` : ""}.</p>
        </div>`,
        attachments: [{ filename: `School-of-Purpose-Receipt-${r.reference}.pdf`, content: Buffer.from(pdf).toString("base64"), content_type: "application/pdf" }],
      });
      await ctx.runMutation(internal.payments.records.saveReceipt, { paymentId: args.paymentId, receiptPdfId, emailed: true });
    } catch (e) {
      console.error("Receipt email failed", e);
      await ctx.runMutation(internal.payments.records.saveReceipt, { paymentId: args.paymentId, receiptPdfId, emailed: false });
    }
    return null;
  },
});
