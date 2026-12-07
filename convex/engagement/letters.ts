// The Monday Letter: written by the founder in the admin area, emailed to every student who
// hasn't switched it off. Sent in batches within the daily email cap, so a big school simply
// takes a little longer to reach everyone.
import { ConvexError, v } from "convex/values";
import { action, internalAction, internalMutation, internalQuery, mutation, query } from "../_generated/server";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";
import { getViewer, requireAdmin } from "../lib/auth.ts";
import { defaultSender, sendEmail } from "../lib/mail.ts";
import { mondayLetterEmail } from "./content.ts";
import { campus, factsFor, modeOf, wants } from "./engine.ts";

const bad = (message: string) => new ConvexError({ code: "BAD_REQUEST", message });

export const list = query({
  args: {},
  handler: async (ctx) => {
    const me = await getViewer(ctx);
    if (!me || (me.role !== "admin" && me.role !== "owner")) return null;
    const rows = await ctx.db.query("mondayLetters").order("desc").take(30);
    return rows.map((r) => ({ _id: r._id, title: r.title, body: r.body, status: r.status, sendAt: r.sendAt ?? null, sentCount: r.sentCount ?? 0, updatedAt: r.updatedAt }));
  },
});

export const save = mutation({
  args: { id: v.optional(v.id("mondayLetters")), title: v.string(), body: v.string() },
  handler: async (ctx, args) => {
    const me = await requireAdmin(ctx);
    const title = args.title.trim(), body = args.body.trim();
    if (title.length < 2 || title.length > 120) throw bad("Give the letter a title (up to 120 characters).");
    if (body.length < 20) throw bad("The letter is a little short.");
    if (body.length > 8000) throw bad("Keep the letter under 8,000 characters.");
    if (args.id) {
      const row = await ctx.db.get("mondayLetters", args.id);
      if (!row) throw bad("Letter not found.");
      if (row.status === "sending" || row.status === "sent") throw bad("This letter has already gone out.");
      await ctx.db.patch("mondayLetters", args.id, { title, body, updatedAt: Date.now() });
      return args.id;
    }
    return await ctx.db.insert("mondayLetters", { title, body, status: "draft", authorId: me._id, updatedAt: Date.now() });
  },
});

// Next Monday at 9am Lagos (08:00 UTC), or this Monday if it's still before then.
function nextMonday9() {
  const d = new Date();
  const target = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), 8, 0, 0));
  const add = (1 - d.getUTCDay() + 7) % 7;
  target.setUTCDate(target.getUTCDate() + add);
  if (target.getTime() <= Date.now()) target.setUTCDate(target.getUTCDate() + 7);
  return target.getTime();
}

export const schedule = mutation({
  args: { id: v.id("mondayLetters"), when: v.union(v.literal("monday"), v.literal("now")) },
  handler: async (ctx, { id, when }) => {
    await requireAdmin(ctx);
    const row = await ctx.db.get("mondayLetters", id);
    if (!row || row.status === "sending" || row.status === "sent") throw bad("This letter can't be scheduled.");
    const sendAt = when === "now" ? Date.now() : nextMonday9();
    await ctx.db.patch("mondayLetters", id, { status: "scheduled", sendAt, updatedAt: Date.now() });
    if (when === "now") await ctx.scheduler.runAfter(0, internal.engagement.letters.sendDue, {});
    return sendAt;
  },
});

export const unschedule = mutation({
  args: { id: v.id("mondayLetters") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const row = await ctx.db.get("mondayLetters", id);
    if (row?.status === "scheduled") await ctx.db.patch("mondayLetters", id, { status: "draft", sendAt: undefined, updatedAt: Date.now() });
    return null;
  },
});

export const remove = mutation({
  args: { id: v.id("mondayLetters") },
  handler: async (ctx, { id }) => {
    await requireAdmin(ctx);
    const row = await ctx.db.get("mondayLetters", id);
    if (row && row.status !== "sending" && row.status !== "sent") await ctx.db.delete("mondayLetters", id);
    return null;
  },
});

type Job = { userId: Id<"users">; email: string; subject: string; html: string; text: string };

export const testJob = internalQuery({
  args: { id: v.id("mondayLetters") },
  handler: async (ctx, { id }): Promise<Job> => {
    const me = await requireAdmin(ctx);
    const row = await ctx.db.get("mondayLetters", id);
    if (!row) throw bad("Letter not found.");
    if (!me.email) throw bad("Your account has no email address.");
    const b = mondayLetterEmail(row, await factsFor(ctx, me, await campus(ctx)));
    return { userId: me._id, email: me.email, subject: `[Test] ${b.subject}`, html: b.html, text: b.text };
  },
});

export const sendTest = action({
  args: { id: v.id("mondayLetters") },
  handler: async (ctx, { id }): Promise<null> => {
    if (!process.env.RESEND_API_KEY) throw new ConvexError({ code: "NOT_IMPLEMENTED", message: "Email sending is not set up." });
    const j: Job = await ctx.runQuery(internal.engagement.letters.testJob, { id });
    await sendEmail({ from: defaultSender(), to: j.email, subject: j.subject, html: j.html, text: j.text, raw: true });
    return null;
  },
});

// The next batch of recipients for a due letter. In test mode only the owner receives it.
export const dueBatch = internalQuery({
  args: { room: v.number() },
  handler: async (ctx, { room }): Promise<{ letterId: Id<"mondayLetters"> | null; jobs: Job[]; done: boolean }> => {
    const due = (await ctx.db.query("mondayLetters").withIndex("by_status_and_sendAt", (q) => q.eq("status", "scheduled").lte("sendAt", Date.now())).first())
      ?? (await ctx.db.query("mondayLetters").withIndex("by_status_and_sendAt", (q) => q.eq("status", "sending")).first());
    if (!due) return { letterId: null, jobs: [], done: true };
    const mode = await modeOf(ctx);
    if (mode === "off") return { letterId: due._id, jobs: [], done: false };
    const c = await campus(ctx);
    const users = (await ctx.db.query("users").take(20000)).filter((u) => u.email && !u.deletionRequestedAt && (mode === "live" ? (!u.role || u.role === "student" || u.role === "owner") : u.role === "owner"));
    const jobs: Job[] = [];
    let remaining = 0;
    for (const u of users) {
      const already = await ctx.db.query("engagementSends").withIndex("by_user_and_key", (q) => q.eq("userId", u._id).eq("key", `letter:${due._id}`)).first();
      if (already || !(await wants(ctx, u._id, "weeklyLetter"))) continue;
      if (jobs.length >= room) { remaining++; continue; }
      const b = mondayLetterEmail(due, await factsFor(ctx, u, c));
      jobs.push({ userId: u._id, email: u.email!, subject: b.subject, html: b.html, text: b.text });
    }
    // In test mode the letter waits after reaching the owner, then goes to students once switched to live.
    return { letterId: due._id, jobs, done: mode === "live" && remaining === 0 };
  },
});

export const mark = internalMutation({
  args: { letterId: v.id("mondayLetters"), sent: v.number(), done: v.boolean(), userIds: v.array(v.id("users")) },
  handler: async (ctx, { letterId, sent, done, userIds }) => {
    for (const userId of userIds) await ctx.db.insert("engagementSends", { userId, key: `letter:${letterId}`, channel: "email", sentAt: Date.now() });
    const row = await ctx.db.get("mondayLetters", letterId);
    if (!row) return null;
    await ctx.db.patch("mondayLetters", letterId, { status: done ? "sent" : "sending", sentCount: (row.sentCount ?? 0) + sent });
    return null;
  },
});

export const sendDue = internalAction({
  args: {},
  handler: async (ctx): Promise<string> => {
    if (!process.env.RESEND_API_KEY) return "letters: no email key";
    const cap = Number(process.env.EMAIL_DAILY_CAP ?? 90);
    const used: number = await ctx.runQuery(internal.engagement.engine.sentToday, {});
    const { letterId, jobs, done } = await ctx.runQuery(internal.engagement.letters.dueBatch, { room: Math.max(0, Math.min(cap - used, 80)) });
    if (!letterId) return "letters: none due";
    const ok: Id<"users">[] = [];
    for (const j of jobs) {
      try { await sendEmail({ from: defaultSender(), to: j.email, subject: j.subject, html: j.html, text: j.text, raw: true }); ok.push(j.userId); }
      catch (e) { console.error("letter email failed", e); }
    }
    await ctx.runMutation(internal.engagement.letters.mark, { letterId, sent: ok.length, done: done && ok.length === jobs.length, userIds: ok });
    return `letters: ${ok.length} sent${done ? ", finished" : ", more next hour"}`;
  },
});
