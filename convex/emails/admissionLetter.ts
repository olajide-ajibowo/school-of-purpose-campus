"use node";

import escapeHtml from "escape-html";
import { defaultReplyTo, defaultSender, sendEmail } from "../lib/mail.ts";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalAction } from "../_generated/server";
import type { Id } from "../_generated/dataModel";
import { buildAdmissionLetter } from "../lib/admissionLetterPdf.ts";

const SITE = (process.env.SITE_URL ?? "https://schoolofpurposeglobal.com").replace(/\/$/, "");
// The school's own address. Set the EMAIL_FROM secret to send from a different verified sender.
const FROM = defaultSender();
const REPLY_TO = defaultReplyTo();

async function toDataUrl(url: string | null): Promise<string | null> {
  if (!url) return null;
  try {
    const res = await fetch(url);
    if (!res.ok) return null;
    const type = res.headers.get("content-type") ?? "image/png";
    const b64 = Buffer.from(await res.arrayBuffer()).toString("base64");
    return `data:${type};base64,${b64}`;
  } catch {
    return null;
  }
}

// Builds the signed, stamped PDF (once), stores it, then emails it to the student.
export const issue = internalAction({
  args: { letterId: v.id("admissionLetters") },
  handler: async (ctx, args): Promise<null> => {
    const l = await ctx.runQuery(internal.academics.letters.forSending, { letterId: args.letterId });
    if (!l) return null;

    let pdfBytes: ArrayBuffer;
    let pdfId: Id<"_storage"> | undefined;
    const stored = l.existingPdfUrl ? await fetch(l.existingPdfUrl).catch(() => null) : null;
    if (stored?.ok) {
      pdfBytes = await stored.arrayBuffer();
    } else {
      const [logo, signature, stamp] = await Promise.all([toDataUrl(`${SITE}/brand/logo-mark.png`), toDataUrl(l.signatureUrl), toDataUrl(l.stampUrl)]);
      pdfBytes = buildAdmissionLetter({ ...l, logo, signature, stamp, schoolEmail: REPLY_TO, verifyUrl: `${SITE}/verify/${l.code}` });
      pdfId = await ctx.storage.store(new Blob([pdfBytes], { type: "application/pdf" }));
    }

    const first = l.fullName.split(" ")[0] ?? l.fullName;
    const final = l.kind === "final";
    const label = final ? "final admission letter" : "provisional admission letter";
    const intro = final
      ? `Following your interview, your admission into the ${l.programmeTitle} (${l.cohortName}) at The School of Purpose is now final.${l.hasHandbook ? " The student handbook is now open to you on your Admissions page and in the Library: please read it before your classes begin." : ""}`
      : `You have been given provisional admission into the ${l.programmeTitle} (${l.cohortName}) at The School of Purpose. Your admission becomes final after your admission interview, so please book your interview time on the Admissions page.`;
    const cta = final ? { text: "Begin your journey", url: `${SITE}/learn` } : { text: "Book your interview", url: `${SITE}/admissions` };
    try {
      await sendEmail({
        from: FROM,
        to: l.email,
        reply_to: REPLY_TO,
        subject: `Your ${label}: ${l.programmeTitle}`,
        text: `Dear ${l.fullName},\n\nCongratulations! ${intro}\n\nYour signed ${label} is attached to this email. You can also download it any time from the Admissions page on the Virtual Campus.\n\n${cta.text}: ${cta.url}\n\nReference: ${l.code}`,
        html: `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#2a1740">
          <h2 style="color:#4b1d7a;margin:0 0 12px">Congratulations, ${escapeHtml(first)}!</h2>
          <p>${escapeHtml(intro)}</p>
          <p>Your signed ${label} is attached to this email. You can also download it any time from the Admissions page on the Virtual Campus.</p>
          <p><a href="${escapeHtml(cta.url)}" style="background:#4b1d7a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">${cta.text}</a></p>
          <p style="font-size:12px;color:#6b5a80">Reference ${escapeHtml(l.code)}. Reply to this email if you have any questions.</p>
        </div>`,
        attachments: [{ filename: `School-of-Purpose-${final ? "Final" : "Provisional"}-Admission-Letter-${l.code}.pdf`, content: Buffer.from(pdfBytes).toString("base64"), content_type: "application/pdf" }],
      });
      await ctx.runMutation(internal.academics.letters.saveResult, { letterId: l._id, pdfId, emailedAt: new Date().toISOString() });
    } catch (e) {
      console.error("Admission letter email failed", e);
      await ctx.runMutation(internal.academics.letters.saveResult, {
        letterId: l._id,
        pdfId,
        emailError: e instanceof Error ? e.message.slice(0, 300) : "Email could not be sent",
      });
    }
    return null;
  },
});

// Rebuilds every stored letter PDF with the current letterhead (logo, school email). Nobody is emailed;
// students and staff simply see the updated PDF the next time they open it.
export const rebuildAll = internalAction({
  args: {},
  handler: async (ctx): Promise<number> => {
    const ids = await ctx.runQuery(internal.academics.letters.allIds, {});
    let done = 0;
    for (const letterId of ids) {
      const l = await ctx.runQuery(internal.academics.letters.forSending, { letterId });
      if (!l) continue;
      const [logo, signature, stamp] = await Promise.all([toDataUrl(`${SITE}/brand/logo-mark.png`), toDataUrl(l.signatureUrl), toDataUrl(l.stampUrl)]);
      const bytes = buildAdmissionLetter({ ...l, logo, signature, stamp, schoolEmail: REPLY_TO, verifyUrl: `${SITE}/verify/${l.code}` });
      const pdfId = await ctx.storage.store(new Blob([bytes], { type: "application/pdf" }));
      await ctx.runMutation(internal.academics.letters.saveResult, { letterId, pdfId, emailError: l.emailError });
      done += 1;
    }
    return done;
  },
});

// Sends every letter whose email never went out. Pass dryRun to only list them.
export const resendUnsent = internalAction({
  args: { dryRun: v.optional(v.boolean()) },
  handler: async (ctx, { dryRun }): Promise<string> => {
    const list = await ctx.runQuery(internal.academics.letters.unsent, {});
    if (!dryRun) for (const l of list) await ctx.runAction(internal.emails.admissionLetter.issue, { letterId: l.id });
    return `${dryRun ? "would send" : "sent"} ${list.length}: ${list.map((l) => `${l.name} (${l.kind})`).join(", ")}`;
  },
});
