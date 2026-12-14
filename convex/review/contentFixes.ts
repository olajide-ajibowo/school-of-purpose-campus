// One-off content fixes the owner asked for (30 Nov 2026).
import { v } from "convex/values";
import { internalMutation, internalQuery } from "../_generated/server.js";
import { deleteClassData } from "../live/classroom.ts";
import { scheduleClassReminder } from "../lib/push.ts";

export const pendingVerses = internalQuery({
  args: {},
  handler: async (ctx) => {
    const units = await ctx.db.query("units").take(2000);
    return units
      .filter((u) => u.scriptures.some((s) => s.pending))
      .map((u) => ({ code: u.code, title: u.title, learn: u.learn.slice(0, 300), all: u.scriptures.map((s) => (s.pending ? `${s.ref} (PENDING)` : s.ref)) }));
  },
});

// Approves every pending verse except those listed in `keepPending` ("code|ref").
export const approveVerses = internalMutation({
  args: { keepPending: v.array(v.string()) },
  handler: async (ctx, args) => {
    const units = await ctx.db.query("units").take(2000);
    const out: string[] = [];
    for (const u of units.filter((x) => x.scriptures.some((s) => s.pending))) {
      const scriptures = u.scriptures.map((s) => (s.pending && !args.keepPending.includes(`${u.code}|${s.ref}`) ? (out.push(`${u.code} ${s.ref}`), { ...s, pending: false }) : s));
      await ctx.db.patch("units", u._id, { scriptures });
    }
    return out;
  },
});

// Hides a course from students (keeps everything for later).
export const hideCourse = internalMutation({
  args: { titleStartsWith: v.string() },
  handler: async (ctx, args) => {
    const hits = (await ctx.db.query("courses").take(500)).filter((c) => c.title.startsWith(args.titleStartsWith));
    for (const c of hits) await ctx.db.patch("courses", c._id, { draft: true });
    return hits.map((c) => c.title);
  },
});

export const renameCourse = internalMutation({
  args: { from: v.string(), to: v.string() },
  handler: async (ctx, args) => {
    const hits = (await ctx.db.query("courses").take(500)).filter((c) => c.title === args.from);
    for (const c of hits) await ctx.db.patch("courses", c._id, { title: args.to });
    return hits.length;
  },
});

export const setCertificateFeeByTitle = internalMutation({
  args: { title: v.string(), ngn: v.number(), usd: v.number() },
  handler: async (ctx, args) => {
    const hits = (await ctx.db.query("programmes").take(50)).filter((p) => p.title === args.title);
    for (const p of hits) await ctx.db.patch("programmes", p._id, { certificateFee: { ngn: args.ngn, usd: args.usd } });
    return hits.map((p) => p.title);
  },
});

export const renameProgramme = internalMutation({
  args: { from: v.string(), to: v.string() },
  handler: async (ctx, args) => {
    const hits = (await ctx.db.query("programmes").take(100)).filter((p) => p.title === args.from);
    for (const p of hits) await ctx.db.patch("programmes", p._id, { title: args.to });
    return hits.length;
  },
});

// Deletes a class (and its attendance, questions and recordings) by exact title.
export const deleteClassByTitle = internalMutation({
  args: { title: v.string() },
  handler: async (ctx, args): Promise<string> => {
    const hits = (await ctx.db.query("sessions").take(1000)).filter((s) => s.title === args.title);
    for (const s of hits) {
      await deleteClassData(ctx, s._id);
      await ctx.db.delete("sessions", s._id);
    }
    return hits.map((s) => `${s.title} ${s.startsAt}`).join("; ") || "none";
  },
});

// Schedules a class for a cohort found by name (meeting link added later by staff in the Lecture Hall).
export const scheduleClass = internalMutation({
  args: { cohortName: v.string(), title: v.string(), lecturerName: v.string(), startsAt: v.string(), durationMin: v.number(), notes: v.optional(v.string()) },
  handler: async (ctx, { cohortName, ...rest }): Promise<string> => {
    const cohort = (await ctx.db.query("cohorts").take(200)).find((c) => c.name.toLowerCase() === cohortName.toLowerCase());
    if (!cohort) throw new Error(`No cohort ${cohortName}`);
    const id = await ctx.db.insert("sessions", { cohortId: cohort._id, ...rest });
    await scheduleClassReminder(ctx, id, rest.startsAt);
    return `${rest.title} scheduled for ${cohort.name} at ${rest.startsAt}`;
  },
});

// Adds back-to-back interview times for a cohort found by name (same rules as the admin screen).
export const addInterviewSlots = internalMutation({
  args: { cohortName: v.string(), startsAt: v.array(v.string()), durationMinutes: v.number() },
  handler: async (ctx, args): Promise<string> => {
    const cohort = (await ctx.db.query("cohorts").take(200)).find((c) => c.name.toLowerCase() === args.cohortName.toLowerCase());
    if (!cohort) throw new Error(`No cohort ${args.cohortName}`);
    let added = 0;
    for (const t of args.startsAt) {
      const iso = new Date(Date.parse(t)).toISOString();
      const dup = await ctx.db.query("interviewSlots").withIndex("by_cohort_and_startsAt", (q) => q.eq("cohortId", cohort._id).eq("startsAt", iso)).first();
      if (dup) continue;
      await ctx.db.insert("interviewSlots", { cohortId: cohort._id, startsAt: iso, durationMinutes: args.durationMinutes });
      added++;
    }
    return `${added} interview times added to ${cohort.name}`;
  },
});

// Sets an open cohort's capacity so the site shows exactly `seats` seats left.
export const setSeatsLeft = internalMutation({
  args: { seats: v.number(), onlyIfNow: v.optional(v.number()) },
  handler: async (ctx, { seats, onlyIfNow }): Promise<string> => {
    const cohorts = await ctx.db.query("cohorts").withIndex("by_isOpen", (q) => q.eq("isOpen", true)).take(50);
    const out: string[] = [];
    for (const c of cohorts) {
      const taken = (await ctx.db.query("enrolments").withIndex("by_cohort", (q) => q.eq("cohortId", c._id)).take(c.capacity + 500)).length;
      const now = Math.max(0, c.capacity - taken);
      if (onlyIfNow !== undefined && now !== onlyIfNow) { out.push(`${c.name}: ${now} left (unchanged)`); continue; }
      await ctx.db.patch("cohorts", c._id, { capacity: taken + seats });
      out.push(`${c.name}: ${now} -> ${seats} left`);
    }
    return out.join(" | ");
  },
});

// Lists a cohort's scheduled classes (title, start, lecturer).
export const listClasses = internalQuery({
  args: { cohortName: v.string() },
  handler: async (ctx, { cohortName }): Promise<string> => {
    const cohort = (await ctx.db.query("cohorts").take(200)).find((c) => c.name.toLowerCase() === cohortName.toLowerCase());
    if (!cohort) return "no cohort";
    const rows = (await ctx.db.query("sessions").take(2000)).filter((s) => s.cohortId === cohort._id);
    return rows.map((s) => `${s.startsAt} | ${s.title} | ${s.lecturerName}`).sort().join("\n") || "none";
  },
});

// Replaces one cohort's classes with the given timetable. Only this cohort's classes are touched.
export const setTimetable = internalMutation({
  args: {
    cohortName: v.string(),
    removeTitles: v.array(v.string()),
    classes: v.array(v.object({ title: v.string(), lecturerName: v.string(), startsAt: v.string(), durationMin: v.number(), notes: v.optional(v.string()) })),
  },
  handler: async (ctx, { cohortName, removeTitles, classes }): Promise<string> => {
    const cohort = (await ctx.db.query("cohorts").take(200)).find((c) => c.name.toLowerCase() === cohortName.toLowerCase());
    if (!cohort) throw new Error(`No cohort ${cohortName}`);
    const mine = (await ctx.db.query("sessions").take(2000)).filter((s) => s.cohortId === cohort._id);
    let removed = 0;
    for (const s of mine.filter((s) => removeTitles.includes(s.title))) {
      await deleteClassData(ctx, s._id);
      await ctx.db.delete("sessions", s._id);
      removed++;
    }
    let added = 0;
    for (const c of classes) {
      if (mine.some((s) => s.title === c.title && s.startsAt === c.startsAt && !removeTitles.includes(s.title))) continue;
      const id = await ctx.db.insert("sessions", { cohortId: cohort._id, ...c });
      await scheduleClassReminder(ctx, id, c.startsAt);
      added++;
    }
    return `${cohort.name}: removed ${removed}, added ${added}`;
  },
});

// Adds (or updates by title) a Library item that links to a file on the website.
export const upsertLinkResource = internalMutation({
  args: { ownerEmail: v.string(), title: v.string(), description: v.string(), category: v.string(), author: v.string(), url: v.string() },
  handler: async (ctx, a): Promise<string> => {
    const owner = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", a.ownerEmail)).first();
    if (!owner) throw new Error("no owner");
    const existing = (await ctx.db.query("resources").take(1000)).find((r) => r.title === a.title);
    const doc = { title: a.title, description: a.description, kind: "pdf" as const, category: a.category, author: a.author, url: a.url, access: "members" as const, published: true };
    if (existing) { await ctx.db.patch("resources", existing._id, doc); return "updated"; }
    await ctx.db.insert("resources", { ...doc, createdBy: owner._id });
    return "added";
  },
});

// Lists what BOWO's knowledge base holds.
export const knowledgeSummary = internalQuery({
  args: {},
  handler: async (ctx): Promise<string> =>
    (await ctx.db.query("knowledgeSources").take(200)).map((s) => `${s.kind} | ${s.title} | ${s.status} | ${s.chunkCount} excerpts`).join("\n") || "empty",
});
