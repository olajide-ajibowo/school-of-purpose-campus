import { ConvexError, v } from "convex/values";
import { internalAction, internalMutation, internalQuery, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import { requireAdmin } from "./lib/auth.ts";
import { defaultReplyTo, defaultSender, sendEmail } from "./lib/mail";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const ROLES = ["community", "media", "chapel"];
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

// Lets an applicant upload an optional voice note before submitting.
export const voiceUploadUrl = mutation({
  args: {},
  handler: async (ctx) => await ctx.storage.generateUploadUrl(),
});

// Public form. The hidden "website" field is a trap for bots.
export const submit = mutation({
  args: {
    role: v.string(),
    name: v.string(),
    email: v.string(),
    whatsapp: v.string(),
    connection: v.string(),
    answers: v.record(v.string(), v.string()),
    voiceId: v.optional(v.id("_storage")),
    website: v.string(),
  },
  handler: async (ctx, a) => {
    if (a.website) return null;
    const email = a.email.trim().toLowerCase();
    if (!ROLES.includes(a.role) || !a.name.trim() || !EMAIL.test(email) || a.whatsapp.replace(/\D/g, "").length < 7) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Please add your name, a valid email and WhatsApp number" });
    }
    const entries = Object.entries(a.answers);
    if (entries.length > 60 || entries.some(([k, val]) => k.length > 40 || val.length > 4000)) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Some answers are too long" });
    }
    const recent = await ctx.db
      .query("volunteerApplications")
      .withIndex("by_email", (q) => q.eq("email", email).gt("_creationTime", Date.now() - 86_400_000))
      .take(3);
    if (recent.length >= 3) throw new ConvexError({ code: "BAD_REQUEST", message: "We already have your application. Thank you!" });
    const id = await ctx.db.insert("volunteerApplications", {
      role: a.role,
      name: a.name.trim().slice(0, 120),
      email,
      whatsapp: a.whatsapp.trim().slice(0, 30),
      connection: a.connection.slice(0, 60),
      answers: a.answers,
      voiceId: a.voiceId,
      status: "new",
    });
    await ctx.scheduler.runAfter(0, internal.vacancies.notify, { id });
    return null;
  },
});

// Sends the school inbox a copy of each new application.
export const notify = internalAction({
  args: { id: v.id("volunteerApplications") },
  handler: async (ctx, { id }) => {
    const app = await ctx.runQuery(internal.vacancies.one, { id });
    if (!app) return;
    const rows = Object.entries(app.answers)
      .map(([k, val]) => `<p style="margin:0 0 10px"><b>${esc(k)}</b><br>${esc(val).replace(/\n/g, "<br>")}</p>`)
      .join("");
    await sendEmail({
      from: defaultSender(),
      to: defaultReplyTo(),
      reply_to: app.email,
      subject: `New volunteer application: ${app.name} (${app.role})`,
      html: `<p><b>${esc(app.name)}</b> applied for <b>${esc(app.role)}</b>.</p><p>Email: ${esc(app.email)}<br>WhatsApp: ${esc(app.whatsapp)}<br>Connection: ${esc(app.connection)}${app.voiceId ? "<br>Voice note: listen in Admin → Volunteers" : ""}</p><hr>${rows}`,
    });
  },
});

export const one = internalQuery({
  args: { id: v.id("volunteerApplications") },
  handler: async (ctx, { id }) => await ctx.db.get("volunteerApplications", id),
});

export const list = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const rows = await ctx.db.query("volunteerApplications").order("desc").take(200);
    return await Promise.all(rows.map(async (r) => ({ ...r, voiceUrl: r.voiceId ? await ctx.storage.getUrl(r.voiceId) : null })));
  },
});

export const setStatus = mutation({
  args: { id: v.id("volunteerApplications"), status: v.union(v.literal("new"), v.literal("shortlisted"), v.literal("declined")) },
  handler: async (ctx, { id, status }) => {
    await requireAdmin(ctx);
    const app = await ctx.db.get("volunteerApplications", id);
    if (!app) return null;
    await ctx.db.patch("volunteerApplications", id, { status });
    // Shortlisting or declining emails the applicant once. Changing back and forth doesn't email twice.
    if (status !== app.status) {
      if (status === "shortlisted" && !app.shortlistEmailedAt) await ctx.scheduler.runAfter(0, internal.vacancies.sendStatusEmail, { id, kind: "shortlisted" });
      if (status === "declined" && !app.declineEmailedAt) await ctx.scheduler.runAfter(0, internal.vacancies.sendStatusEmail, { id, kind: "declined" });
    }
    return null;
  },
});

// Sends (or resends) the email for the applicant's current status by hand, e.g. for someone
// shortlisted or declined before these emails existed.
export const resendStatusEmail = mutation({
  args: { id: v.id("volunteerApplications") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const app = await ctx.db.get("volunteerApplications", id);
    if (!app || app.status === "new") throw new ConvexError({ code: "BAD_REQUEST", message: "Shortlist or decline this applicant first" });
    await ctx.scheduler.runAfter(0, internal.vacancies.sendStatusEmail, { id, kind: app.status });
    return null;
  },
});

const ROLE_TITLES: Record<string, string> = {
  community: "Student Success & Community Manager",
  media: "Social Media & Marketing Lead",
  chapel: "Chapel & Devotional Lead",
};
const SITE = (process.env.SITE_URL ?? "https://schoolofpurposeglobal.com").replace(/\/$/, "");

function statusEmail(kind: "shortlisted" | "declined", app: { name: string; whatsapp: string }, role: string) {
  const first = app.name.split(" ")[0] || app.name;
  const opening = `Thank you for applying to volunteer with The School of Purpose as our ${role}.`;
  if (kind === "shortlisted") {
    return {
      subject: `You've been shortlisted: ${role}`,
      text: `Dear ${app.name},\n\n${opening}\n\nWe're glad to tell you that you have been shortlisted.\n\nOur team will contact you shortly on WhatsApp (${app.whatsapp}) or by email with the next step. If anything has changed, simply reply to this email.\n\nThank you for offering your gifts to serve.\n\nThe School of Purpose team`,
      html: `<h2 style="color:#4b1d7a;margin:0 0 12px">Congratulations, ${esc(first)}!</h2>
          <p>Thank you for applying to volunteer with The School of Purpose as our <b>${esc(role)}</b>.</p>
          <p>We're glad to tell you that you have been <b>shortlisted</b>.</p>
          <p>Our team will contact you shortly on WhatsApp (${esc(app.whatsapp)}) or by email with the next step. If anything has changed, simply reply to this email.</p>
          <p>Thank you for offering your gifts to serve.</p>
          <p style="margin-top:18px">The School of Purpose team</p>`,
    };
  }
  const url = `${SITE}/vacancies`;
  return {
    subject: `Your volunteer application: ${role}`,
    text: `Dear ${app.name},\n\n${opening} We truly appreciate the time you took and the heart you showed.\n\nAfter careful consideration, we will not be moving forward with your application for this role at this time.\n\nThis is not the end of the road. You are welcome to apply again in future, or to apply for any other role that fits your gifts. You can see our open roles here: ${url}\n\nWe pray God's best for you as you walk in your purpose.\n\nThe School of Purpose team`,
    html: `<h2 style="color:#4b1d7a;margin:0 0 12px">Dear ${esc(first)},</h2>
          <p>Thank you for applying to volunteer with The School of Purpose as our <b>${esc(role)}</b>. We truly appreciate the time you took and the heart you showed.</p>
          <p>After careful consideration, we will not be moving forward with your application for this role at this time.</p>
          <p>This is not the end of the road. You are welcome to <b>apply again in future</b>, or to apply for <b>any other role</b> that fits your gifts.</p>
          <p><a href="${esc(url)}" style="background:#4b1d7a;color:#fff;padding:10px 18px;border-radius:8px;text-decoration:none">See open roles</a></p>
          <p>We pray God's best for you as you walk in your purpose.</p>
          <p style="margin-top:18px">The School of Purpose team</p>`,
  };
}

// Emails the applicant about a shortlist or decline, in the same school frame as the admission emails.
export const sendStatusEmail = internalAction({
  args: { id: v.id("volunteerApplications"), kind: v.union(v.literal("shortlisted"), v.literal("declined")) },
  handler: async (ctx, { id, kind }) => {
    const app = await ctx.runQuery(internal.vacancies.one, { id });
    if (!app || app.status !== kind) return;
    const mail = statusEmail(kind, app, ROLE_TITLES[app.role] ?? app.role);
    try {
      await sendEmail({ from: defaultSender(), to: app.email, reply_to: defaultReplyTo(), ...mail });
      await ctx.runMutation(internal.vacancies.saveStatusEmail, { id, kind, emailedAt: Date.now() });
    } catch (e) {
      console.error("Volunteer status email failed", e);
      await ctx.runMutation(internal.vacancies.saveStatusEmail, { id, kind, error: e instanceof Error ? e.message.slice(0, 300) : "Email could not be sent" });
    }
  },
});

export const saveStatusEmail = internalMutation({
  args: { id: v.id("volunteerApplications"), kind: v.union(v.literal("shortlisted"), v.literal("declined")), emailedAt: v.optional(v.number()), error: v.optional(v.string()) },
  handler: async (ctx, { id, kind, emailedAt, error }) => {
    const patch =
      kind === "shortlisted"
        ? emailedAt ? { shortlistEmailedAt: emailedAt, shortlistEmailError: undefined } : { shortlistEmailError: error }
        : emailedAt ? { declineEmailedAt: emailedAt, declineEmailError: undefined } : { declineEmailError: error };
    await ctx.db.patch("volunteerApplications", id, patch);
    return null;
  },
});

export const pendingStatusEmails = internalQuery({
  args: {},
  handler: async (ctx) => {
    const out: { id: Id<"volunteerApplications">; name: string; kind: "shortlisted" | "declined" }[] = [];
    for (const kind of ["shortlisted", "declined"] as const) {
      const rows = await ctx.db.query("volunteerApplications").withIndex("by_status", (q) => q.eq("status", kind)).take(500);
      for (const r of rows) if (!(kind === "shortlisted" ? r.shortlistEmailedAt : r.declineEmailedAt)) out.push({ id: r._id, name: r.name, kind });
    }
    return out;
  },
});

// Emails everyone already shortlisted or declined who hasn't had their email yet. Pass dryRun to only list them.
export const sendPendingStatusEmails = internalAction({
  args: { dryRun: v.optional(v.boolean()) },
  handler: async (ctx, { dryRun }): Promise<string> => {
    const list = await ctx.runQuery(internal.vacancies.pendingStatusEmails, {});
    if (!dryRun) for (const p of list) await ctx.runAction(internal.vacancies.sendStatusEmail, { id: p.id, kind: p.kind });
    return `${dryRun ? "would send" : "sent"} ${list.length}: ${list.map((p) => `${p.name} (${p.kind})`).join(", ")}`;
  },
});
