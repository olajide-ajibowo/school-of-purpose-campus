"use node";

import escapeHtml from "escape-html";
import { defaultReplyTo, defaultSender, sendEmail } from "../lib/mail.ts";
import { v } from "convex/values";
import { internal } from "../_generated/api";
import { internalAction } from "../_generated/server";

// Emails an alert for a new message or reply. Needs the RESEND_API_KEY secret; EMAIL_FROM sets the sender.
// Without it nothing is sent, and the in-app notification still works.
export const messageAlert = internalAction({
  args: { userId: v.id("users"), fromName: v.string(), preview: v.string(), path: v.string() },
  handler: async (ctx, args): Promise<null> => {
    // Without an email key nothing is sent, and the in-app notification still works.
    if (!process.env.RESEND_API_KEY) return null;
    const from = defaultSender();
    const to = await ctx.runQuery(internal.emails.lookup.recipient, { userId: args.userId });
    if (!to) return null;
    const site = process.env.SITE_URL?.replace(/\/$/, "");
    const link = site ? `${site}${args.path}` : null;
    const title = `You have a message from ${args.fromName}`;
    try {
      await sendEmail({
        from,
        to: to.email,
        subject: title,
        text: `${to.name ? `Hello ${to.name},\n\n` : ""}${title}.\n\n"${args.preview}"\n\n${link ? `Read and reply here: ${link}\n\n` : "Sign in to the School of Purpose Virtual Campus to read and reply.\n\n"}You can turn message alerts off in your notification settings.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#2a1740">
          <h2 style="color:#4b1d7a;margin:0 0 12px">${escapeHtml(title)}</h2>
          ${to.name ? `<p>Hello ${escapeHtml(to.name)},</p>` : ""}
          <blockquote style="border-left:4px solid #7ddf9b;margin:12px 0;padding:8px 14px;background:#f6f1fb">${escapeHtml(args.preview)}</blockquote>
          ${link ? `<p><a href="${escapeHtml(link)}" style="background:#4b1d7a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Read the message</a></p>` : "<p>Sign in to the School of Purpose Virtual Campus to read and reply.</p>"}
          <p style="font-size:12px;color:#6b5a80">You can turn message alerts off in your notification settings.</p>
        </div>`,
      });
    } catch (e) {
      console.error("Message alert email failed", e);
    }
    return null;
  },
});

// A copy of an in-app notification: title, message and a button to open it on the campus.
// Sent to the parent or guardian named on an under-18 applicant's form.
export const guardianNotice = internalAction({
  args: { to: v.string(), guardianName: v.string(), applicantName: v.string(), cohortName: v.string() },
  handler: async (_ctx, args): Promise<null> => {
    if (!process.env.RESEND_API_KEY) return null;
    const reply = defaultReplyTo();
    const body = [
      `${args.applicantName} has applied to the School of Purpose for ${args.cohortName}, and named you as their parent or guardian.`,
      "Because they are under 18, the form says that you agree to their application and consent to the School using their details, and yours, to process the admission and keep in touch about their studies.",
      `If you did not give this consent, or you want to withdraw it, reply to this email or write to ${reply}. We will stop processing the application.`,
    ];
    try {
      await sendEmail({
        from: defaultSender(),
        to: args.to,
        subject: `${args.applicantName}'s application to the School of Purpose`,
        text: `Hello ${args.guardianName},\n\n${body.join("\n\n")}\n\nThe School of Purpose`,
        html: `<p>Hello ${escapeHtml(args.guardianName)},</p>${body.map((p) => `<p>${escapeHtml(p)}</p>`).join("")}<p>The School of Purpose</p>`,
      });
    } catch (e) {
      console.error("Guardian email failed", e);
    }
    return null;
  },
});

export const notice = internalAction({
  args: { userId: v.id("users"), title: v.string(), body: v.string(), path: v.string(), to: v.optional(v.string()) },
  handler: async (ctx, args): Promise<null> => {
    if (!process.env.RESEND_API_KEY) return null;
    const person = await ctx.runQuery(internal.emails.lookup.recipient, { userId: args.userId });
    const email = args.to ?? person?.email;
    if (!email) return null;
    const site = process.env.SITE_URL?.replace(/\/$/, "");
    const link = site ? `${site}${args.path}` : null;
    const name = person?.name ?? "";
    const paras = args.body.split(/\n+/).map((p) => `<p>${escapeHtml(p)}</p>`).join("");
    try {
      await sendEmail({
        from: defaultSender(),
        to: email,
        subject: args.title,
        text: `${name ? `Hello ${name},\n\n` : ""}${args.body}\n\n${link ? `Open it on the Virtual Campus: ${link}\n\n` : ""}You can choose which emails you get in your notification settings.`,
        html: `<h2 style="color:#4b1d7a;margin:0 0 12px">${escapeHtml(args.title)}</h2>
          ${name ? `<p>Hello ${escapeHtml(name)},</p>` : ""}
          ${paras}
          ${link ? `<p style="margin-top:18px"><a href="${escapeHtml(link)}" style="background:#4b1d7a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Open on the Virtual Campus</a></p>` : ""}
          <p style="font-size:12px;color:#6b5a80">You can choose which emails you get in your notification settings.</p>`,
      });
    } catch (e) {
      console.error("Notification email failed", e);
    }
    return null;
  },
});

// "Class starts soon" email. Same EMAIL_FROM rule as message alerts; one email per student.
export const classReminder = internalAction({
  args: { userIds: v.array(v.id("users")), title: v.string(), lecturerName: v.string(), minutes: v.number(), path: v.string() },
  handler: async (ctx, args): Promise<null> => {
    // Without an email key nothing is sent, and the in-app notification still works.
    if (!process.env.RESEND_API_KEY) return null;
    const from = defaultSender();
    const people = await ctx.runQuery(internal.emails.lookup.recipients, { userIds: args.userIds });
    const site = process.env.SITE_URL?.replace(/\/$/, "");
    const link = site ? `${site}${args.path}` : null;
    const subject = `Class starts in about ${args.minutes} minutes: ${args.title}`;
    for (const to of people) {
      try {
        await sendEmail({
          from,
          to: to.email,
          subject,
          text: `${to.name ? `Hello ${to.name},\n\n` : ""}"${args.title}" with ${args.lecturerName} starts in about ${args.minutes} minutes.\n\n${link ? `Join here: ${link}\n\n` : "Sign in to the School of Purpose Virtual Campus and open Classes to join.\n\n"}You can turn class reminders off in your notification settings.`,
          html: `<div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;color:#2a1740">
            <h2 style="color:#4b1d7a;margin:0 0 12px">Your class starts soon</h2>
            ${to.name ? `<p>Hello ${escapeHtml(to.name)},</p>` : ""}
            <p><strong>${escapeHtml(args.title)}</strong> with ${escapeHtml(args.lecturerName)} starts in about ${args.minutes} minutes.</p>
            ${link ? `<p><a href="${escapeHtml(link)}" style="background:#4b1d7a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">Open the class</a></p>` : "<p>Sign in to the School of Purpose Virtual Campus and open Classes to join.</p>"}
            <p style="font-size:12px;color:#6b5a80">You can turn class reminders off in your notification settings.</p>
          </div>`,
        });
      } catch (e) {
        console.error("Class reminder email failed", e);
      }
    }
    return null;
  },
});

// Staff check that the school's email works end to end: sends one branded test message.
export const testDelivery = internalAction({
  args: { to: v.string() },
  handler: async (_ctx, args): Promise<null> => {
    await sendEmail({
      from: defaultSender(),
      to: args.to,
      subject: "Test from the School of Purpose Virtual Campus",
      text: "This is a test. If you can read it, the school's email is working.",
      html: `<h2 style="color:#4b1d7a;margin:0 0 12px">Email is working</h2><p>This is a test from the Virtual Campus. If you can read it, the school's email is set up correctly, and replies to school emails will arrive in this inbox.</p>`,
    });
    return null;
  },
});
