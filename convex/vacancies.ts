import { ConvexError, v } from "convex/values";
import { internalAction, internalQuery, mutation, query } from "./_generated/server";
import { internal } from "./_generated/api";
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
    await ctx.db.patch("volunteerApplications", id, { status });
    return null;
  },
});
