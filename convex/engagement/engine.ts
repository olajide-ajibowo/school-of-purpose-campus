// Decides who gets which engagement email, keeps the limits, and sends.
// Limits: one engagement email per person every two days, nothing between 10pm and 7am Lagos time,
// a daily cap for the whole school (EMAIL_DAILY_CAP, default 90) so the free email plan isn't exceeded.
// Mode: "test" (the default) sends only to the owner; "live" sends to students; "off" sends nothing.
import { ConvexError, v } from "convex/values";
import { action, internalAction, internalMutation, internalQuery, mutation, query, type QueryCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { getViewer, requireAdmin } from "../lib/auth.ts";
import { defaultSender, sendEmail } from "../lib/mail.ts";
import { WELCOME_STEPS, STEP_LABELS, welcomeEmail, mondayLetterEmail, holidayEmail, christmasDayEmail, newYearEmail, classPrepEmail, type Facts, type WelcomeStep } from "./content.ts";

const DAY = 86400_000;
const BLUEPRINT_SECTIONS = 13;
const dailyCap = () => Number(process.env.EMAIL_DAILY_CAP ?? 90);
export type Mode = "off" | "test" | "live";

async function modeOf(ctx: QueryCtx): Promise<Mode> {
  const s = await ctx.db.query("schoolSettings").first();
  return s?.engagementMode ?? "test";
}

const firstName = (u: Doc<"users">) => (u.name?.trim().split(/\s+/)[0] || u.email?.split("@")[0] || "friend").replace(/^./, (c) => c.toUpperCase());

async function campus(ctx: QueryCtx) {
  const users = await ctx.db.query("users").take(20000);
  const students = users.filter((u) => !u.role || u.role === "student");
  const tribes = (await ctx.db.query("tribes").withIndex("by_archived", (q) => q.eq("archived", false)).take(50));
  const withCounts = [];
  for (const t of tribes) {
    const members = (await ctx.db.query("tribeMembers").withIndex("by_tribe", (q) => q.eq("tribeId", t._id)).take(2000)).length;
    withCounts.push({ name: t.name, members });
  }
  withCounts.sort((a, b) => b.members - a.members);
  const upcoming = await ctx.db.query("audioRooms").withIndex("by_status_and_startsAt", (q) => q.eq("status", "scheduled").gt("startsAt", new Date().toISOString())).take(50);
  const ph = upcoming.find((r) => /purpose hour/i.test(r.title) && !r.tribeId) ?? null;
  return {
    studentCount: students.length,
    joinedThisWeek: students.filter((u) => u._creationTime > Date.now() - 7 * DAY).length,
    tribes: withCounts,
    purposeHour: ph ? { title: ph.title, startsAt: ph.startsAt, host: ph.hostName } : null,
  };
}

async function factsFor(ctx: QueryCtx, u: Doc<"users">, c: Awaited<ReturnType<typeof campus>>): Promise<Facts> {
  const bp = await ctx.db.query("blueprints").withIndex("by_user", (q) => q.eq("userId", u._id)).first();
  const written = bp ? Object.values(bp.items).filter((x) => x.trim()).length : 0;
  const enr = await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", u._id)).collect();
  const registered = enr.some((e) => e.status === "active" || e.status === "pending");
  return { firstName: firstName(u), ...c, blueprintWritten: written, blueprintTotal: BLUEPRINT_SECTIONS, registered };
}

async function wants(ctx: QueryCtx, userId: Id<"users">, kind: "engagement" | "weeklyLetter") {
  const p = await ctx.db.query("notificationPrefs").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
  return p?.[kind] !== false && p?.email !== false;
}

// Which welcome step (if any) this person is due now.
async function dueStep(ctx: QueryCtx, u: Doc<"users">, c: Awaited<ReturnType<typeof campus>>): Promise<WelcomeStep | null> {
  const age = Date.now() - u._creationTime;
  if (age > 16 * DAY) return null;
  const sent = async (step: WelcomeStep) => !!(await ctx.db.query("engagementSends").withIndex("by_user_and_key", (q) => q.eq("userId", u._id).eq("key", `welcome:${step}`)).first());
  const hasTribe = !!(await ctx.db.query("tribeMembers").withIndex("by_user", (q) => q.eq("userId", u._id)).first());
  const usedBowo = !!(await ctx.db.query("bowoConversations").withIndex("by_user_and_updatedAt", (q) => q.eq("userId", u._id)).first());
  const posted = !!(await ctx.db.query("squarePosts").withIndex("by_author", (q) => q.eq("authorId", u._id)).first());
  const bp = await ctx.db.query("blueprints").withIndex("by_user", (q) => q.eq("userId", u._id)).first();
  const wrote = bp ? Object.values(bp.items).some((x) => x.trim()) : false;
  const phSoon = c.purposeHour && Date.parse(c.purposeHour.startsAt) - Date.now() < 3 * DAY;

  if (!(await sent("welcome"))) return "welcome";
  if (age >= 1 * DAY && !hasTribe && !(await sent("tribe"))) return "tribe";
  if (age >= 2 * DAY && !usedBowo && !(await sent("bowo"))) return "bowo";
  if (phSoon && !(await sent("purposeHour"))) return "purposeHour";
  if (age >= 6 * DAY && !posted && !(await sent("firstPost"))) return "firstPost";
  if (age >= 8 * DAY && !wrote && !(await sent("blueprint"))) return "blueprint";
  if (age >= 13 * DAY && !hasTribe && !usedBowo && !posted && !wrote && !(await sent("checkIn"))) return "checkIn";
  return null;
}

type Job = { userId: Id<"users">; email: string; key: string; subject: string; html: string; text: string };

// Builds this hour's welcome emails, keeping every limit.
export const welcomeBatch = internalQuery({
  args: { room: v.number() },
  handler: async (ctx, { room }): Promise<Job[]> => {
    if ((await modeOf(ctx)) !== "live" || room <= 0) return [];
    const c = await campus(ctx);
    const fresh = (await ctx.db.query("users").order("desc").take(3000)).filter((u) => (!u.role || u.role === "student") && u.email && !u.deletionRequestedAt && Date.now() - u._creationTime < 16 * DAY);
    const jobs: Job[] = [];
    for (const u of fresh) {
      if (jobs.length >= room) break;
      if (!(await wants(ctx, u._id, "engagement"))) continue;
      const last = await ctx.db.query("engagementSends").withIndex("by_user_and_channel", (q) => q.eq("userId", u._id).eq("channel", "email").gt("sentAt", Date.now() - 2 * DAY)).first();
      const step = await dueStep(ctx, u, c);
      if (!step || (last && step !== "welcome")) continue;
      const built = welcomeEmail(step, await factsFor(ctx, u, c));
      jobs.push({ userId: u._id, email: u.email!, key: `welcome:${step}`, subject: built.subject, html: built.html, text: built.text });
    }
    return jobs;
  },
});

export const sentToday = internalQuery({
  args: {},
  handler: async (ctx) => (await ctx.db.query("engagementSends").withIndex("by_channel_and_sentAt", (q) => q.eq("channel", "email").gt("sentAt", Date.now() - DAY)).take(5000)).length,
});

export const record = internalMutation({
  args: { userId: v.id("users"), key: v.string() },
  handler: async (ctx, args) => { await ctx.db.insert("engagementSends", { ...args, channel: "email", sentAt: Date.now() }); return null; },
});

const lagosHour = () => (new Date().getUTCHours() + 1) % 24;

async function deliver(jobs: Job[], onSent: (j: Job) => Promise<unknown>) {
  let ok = 0;
  for (const j of jobs) {
    try {
      await sendEmail({ from: defaultSender(), to: j.email, subject: j.subject, html: j.html, text: j.text, raw: true });
      await onSent(j);
      ok++;
    } catch (e) {
      console.error("engagement email failed", j.key, e);
    }
  }
  return ok;
}

// Every hour: welcome series, then any Monday Letter that is due.
export const tick = internalAction({
  args: {},
  handler: async (ctx): Promise<string> => {
    if (!process.env.RESEND_API_KEY) return "no email key";
    const h = lagosHour();
    if (h < 7 || h >= 22) return "quiet hours";
    const room = dailyCap() - (await ctx.runQuery(internal.engagement.engine.sentToday, {}));
    const jobs = await ctx.runQuery(internal.engagement.engine.welcomeBatch, { room: Math.min(room, 40) });
    const sent = await deliver(jobs, (j) => ctx.runMutation(internal.engagement.engine.record, { userId: j.userId, key: j.key }));
    const letters: string = await ctx.runAction(internal.engagement.letters.sendDue, {});
    return `welcome: ${sent}; ${letters}`;
  },
});

// ---- Admin controls ----

export const settings = query({
  args: {},
  handler: async (ctx) => {
    const me = await getViewer(ctx);
    if (!me || (me.role !== "admin" && me.role !== "owner")) return null;
    const c = await campus(ctx);
    const today = (await ctx.db.query("engagementSends").withIndex("by_channel_and_sentAt", (q) => q.eq("channel", "email").gt("sentAt", Date.now() - DAY)).take(5000)).length;
    return { mode: await modeOf(ctx), sentToday: today, dailyCap: dailyCap(), steps: WELCOME_STEPS.map((s) => ({ id: s, label: STEP_LABELS[s] })), purposeHour: c.purposeHour };
  },
});

export const setMode = mutation({
  args: { mode: v.union(v.literal("off"), v.literal("test"), v.literal("live")) },
  handler: async (ctx, { mode }) => {
    const me = await requireAdmin(ctx);
    if (mode === "live" && me.role !== "owner") throw new ConvexError({ code: "FORBIDDEN", message: "Only the owner can switch emails on for students." });
    const s = await ctx.db.query("schoolSettings").first();
    if (s) await ctx.db.patch("schoolSettings", s._id, { engagementMode: mode });
    else await ctx.db.insert("schoolSettings", { engagementMode: mode });
    return null;
  },
});

export const previewJobs = internalQuery({
  args: { userId: v.id("users"), step: v.optional(v.string()) },
  handler: async (ctx, { userId, step }): Promise<{ email: string; jobs: { subject: string; html: string; text: string }[] }> => {
    const me = await ctx.db.get("users", userId);
    if (!me?.email) throw new ConvexError({ code: "BAD_REQUEST", message: "Your account has no email address." });
    const f = await factsFor(ctx, me, await campus(ctx));
    if (step === "classprep") {
      return { email: me.email, jobs: [true, false].map((r) => { const b = classPrepEmail({ ...f, registered: r }); return { subject: `[Preview ${r ? "Registered" : "Not registered"}] ${b.subject}`, html: b.html, text: b.text }; }) };
    }
    if (step === "newyear") {
      const b = newYearEmail(f);
      return { email: me.email, jobs: [{ subject: `[Preview New Year] ${b.subject}`, html: b.html, text: b.text }] };
    }
    if (step === "christmas") {
      return { email: me.email, jobs: [holidayEmail(f), christmasDayEmail(f)].map((b, i) => ({ subject: `[Preview ${i ? "Christmas Day" : "Holiday"}] ${b.subject}`, html: b.html, text: b.text })) };
    }
    const steps = step ? WELCOME_STEPS.filter((s) => s === step) : [...WELCOME_STEPS];
    const jobs = steps.map((s) => { const b = welcomeEmail(s, f); return { subject: `[Preview ${STEP_LABELS[s].split(".")[0]}] ${b.subject}`, html: b.html, text: b.text }; });
    if (!step) {
      const sample = mondayLetterEmail({ title: "On waiting seasons", body: "This is where your Monday Letter goes. Write it in the Monday Letter box in the admin area.\n\nEach blank line starts a new paragraph." }, f);
      jobs.push({ subject: `[Preview 8] ${sample.subject}`, html: sample.html, text: sample.text });
    }
    return { email: me.email, jobs };
  },
});

export const adminCheck = internalQuery({
  args: {},
  handler: async (ctx) => (await requireAdmin(ctx))._id,
});

// Sends every email in the series to the admin who presses the button, filled in with their own details.
// Until the school's domain is verified, Resend only accepts mail from its own test address.
const PREVIEW_FALLBACK_FROM = "School of Purpose <onboarding@resend.dev>";
async function sendPreview(to: string, j: { subject: string; html: string; text: string }) {
  try {
    await sendEmail({ from: defaultSender(), to, subject: j.subject, html: j.html, text: j.text, raw: true });
  } catch (e) {
    if (!/not verified/i.test(String(e))) throw e;
    await sendEmail({ from: PREVIEW_FALLBACK_FROM, to, subject: j.subject, html: j.html, text: j.text, raw: true });
  }
}

export const sendPreviews = action({
  args: { step: v.optional(v.string()), to: v.optional(v.string()) },
  handler: async (ctx, { step, to }): Promise<number> => {
    if (!process.env.RESEND_API_KEY) throw new ConvexError({ code: "NOT_IMPLEMENTED", message: "Email sending is not set up." });
    const userId: Id<"users"> = await ctx.runQuery(internal.engagement.engine.adminCheck, {});
    const { email, jobs } = await ctx.runQuery(internal.engagement.engine.previewJobs, { userId, step });
    let n = 0;
    for (const j of jobs) { await sendPreview(to?.trim() || email, j); n++; }
    return n;
  },
});

// Same previews, run from the backend jobs workflow for a named owner and address.
export const sendPreviewsAs = internalAction({
  args: { ownerEmail: v.string(), to: v.string(), step: v.optional(v.string()) },
  handler: async (ctx, { ownerEmail, to, step }): Promise<string> => {
    const userId: Id<"users"> | null = await ctx.runQuery(internal.engagement.engine.userByEmail, { email: ownerEmail });
    if (!userId) return "no such user";
    const { jobs } = await ctx.runQuery(internal.engagement.engine.previewJobs, { userId, step });
    const out: string[] = [];
    for (const j of jobs) {
      try { await sendPreview(to, j); out.push(`sent: ${j.subject}`); } catch (e) { out.push(`FAILED ${j.subject}: ${String(e).slice(0, 200)}`); }
    }
    return out.join(" | ");
  },
});

export const userByEmail = internalQuery({
  args: { email: v.string() },
  handler: async (ctx, { email }) => (await ctx.db.query("users").withIndex("email", (q) => q.eq("email", email)).first())?._id ?? null,
});

// Exposed for the Monday Letter sender.
export { campus, factsFor, wants, modeOf };

// ---- Seasonal campaigns (Christmas 2026): one email to every student, once. ----
const SEASONAL = { holiday: holidayEmail, christmas: christmasDayEmail, newyear: newYearEmail, classprep: classPrepEmail } as const;
type SeasonKind = keyof typeof SEASONAL;
const seasonKind = v.union(v.literal("holiday"), v.literal("christmas"), v.literal("newyear"), v.literal("classprep"));

export const seasonalBatch = internalQuery({
  args: { kind: seasonKind, limit: v.number() },
  handler: async (ctx, { kind, limit }): Promise<{ jobs: Job[]; remaining: number }> => {
    const c = await campus(ctx);
    const everyone = (await ctx.db.query("users").take(20000)).filter((u) => (kind === "newyear" || kind === "classprep" || !u.role || u.role === "student") && u.email && u.email !== "tour-demo@schoolofpurposeglobal.com" && !u.deletionRequestedAt);
    const jobs: Job[] = [];
    let remaining = 0;
    for (const u of everyone) {
      const key = `season:${kind}`;
      if (await ctx.db.query("engagementSends").withIndex("by_user_and_key", (q) => q.eq("userId", u._id).eq("key", key)).first()) continue;
      if (!(await wants(ctx, u._id, "engagement"))) continue;
      remaining++;
      if (jobs.length >= limit) continue;
      const built = SEASONAL[kind as SeasonKind](await factsFor(ctx, u, c));
      jobs.push({ userId: u._id, email: u.email!, key, subject: built.subject, html: built.html, text: built.text });
    }
    return { jobs, remaining };
  },
});

// Sends a seasonal email to students who haven't had it, up to the free plan's daily limit,
// and carries on the next day if more are waiting. dryRun only counts.
export const sendSeasonal = internalAction({
  args: { kind: seasonKind, dryRun: v.optional(v.boolean()) },
  handler: async (ctx, { kind, dryRun }): Promise<string> => {
    const room = dailyCap() - (await ctx.runQuery(internal.engagement.engine.sentToday, {}));
    const { jobs, remaining } = await ctx.runQuery(internal.engagement.engine.seasonalBatch, { kind, limit: dryRun ? 0 : Math.max(0, room) });
    if (dryRun) return `${kind}: ${remaining} students would receive it (room today: ${room})`;
    const ok = await deliver(jobs, (j) => ctx.runMutation(internal.engagement.engine.record, { userId: j.userId, key: j.key }));
    const left = remaining - ok;
    if (left > 0) await ctx.scheduler.runAfter(DAY, internal.engagement.engine.sendSeasonal, { kind });
    return `${kind}: sent ${ok}, still to send ${left}`;
  },
});

// Schedules a seasonal email for a set time (ISO, UTC).
export const scheduleSeasonal = internalMutation({
  args: { kind: seasonKind, at: v.string() },
  handler: async (ctx, { kind, at }): Promise<string> => {
    const id: string = await ctx.scheduler.runAt(new Date(at).getTime(), internal.engagement.engine.sendSeasonal, { kind });
    return `${kind} scheduled for ${at} (${id})`;
  },
});
