import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { requireAdmin, requireViewer, isAdminRole } from "../lib/auth.ts";
import { notify } from "../lib/notify.ts";

const MAX_SLOTS_PER_COHORT = 200;
const DURATIONS = [15, 20, 30, 45, 60];

const bad = (message: string) => new ConvexError({ code: "BAD_REQUEST", message });

const describe = (startsAt: string) =>
  new Date(startsAt).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" }) + " (Lagos time)";

async function notifyAdmins(ctx: MutationCtx, title: string, body: string) {
  const people = await ctx.db.query("users").take(300);
  for (const a of people.filter((u) => isAdminRole(u.role))) {
    await notify(ctx, a._id, "messages", title, body, "/admin?tab=cohorts");
  }
}

// Only students who have handed in the admission form for this cohort can book.
async function requireApplicant(ctx: QueryCtx | MutationCtx, cohortId: Id<"cohorts">): Promise<Doc<"users">> {
  const user = await requireViewer(ctx);
  const app = await ctx.db
    .query("admissionApplications")
    .withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id).eq("cohortId", cohortId))
    .unique();
  if (!app) throw new ConvexError({ code: "FORBIDDEN", message: "Please fill in the admission form first" });
  return user;
}

async function myBooking(ctx: QueryCtx | MutationCtx, userId: Id<"users">, cohortId: Id<"cohorts">) {
  return await ctx.db
    .query("interviewBookings")
    .withIndex("by_user_and_cohort", (q) => q.eq("userId", userId).eq("cohortId", cohortId))
    .unique();
}

// ---------- Students ----------

export const forStudent = query({
  args: { cohortId: v.id("cohorts") },
  handler: async (ctx, args) => {
    const user = await requireApplicant(ctx, args.cohortId);
    const now = new Date().toISOString();
    const booking = await myBooking(ctx, user._id, args.cohortId);
    const mine = booking ? await ctx.db.get("interviewSlots", booking.slotId) : null;
    const upcoming = await ctx.db
      .query("interviewSlots")
      .withIndex("by_cohort_and_startsAt", (q) => q.eq("cohortId", args.cohortId).gt("startsAt", now))
      .take(MAX_SLOTS_PER_COHORT);
    const taken = await ctx.db
      .query("interviewBookings")
      .withIndex("by_cohort", (q) => q.eq("cohortId", args.cohortId))
      .take(MAX_SLOTS_PER_COHORT * 2);
    const takenIds = new Set(taken.map((b) => b.slotId));
    return {
      booking: mine && booking ? { slotId: mine._id, startsAt: mine.startsAt, durationMinutes: mine.durationMinutes, location: booking.link ?? mine.location ?? null, sharedAt: booking.sharedAt ?? null } : null,
      // Where to meet is only shown after booking.
      open: upcoming.filter((s) => !takenIds.has(s._id)).map((s) => ({ _id: s._id, startsAt: s.startsAt, durationMinutes: s.durationMinutes })),
    };
  },
});

export const book = mutation({
  args: { slotId: v.id("interviewSlots") },
  handler: async (ctx, args) => {
    const slot = await ctx.db.get("interviewSlots", args.slotId);
    if (!slot) throw new ConvexError({ code: "NOT_FOUND", message: "That time is no longer offered" });
    const user = await requireApplicant(ctx, slot.cohortId);
    if (slot.startsAt <= new Date().toISOString()) throw bad("That time has already passed");
    const holder = await ctx.db.query("interviewBookings").withIndex("by_slot", (q) => q.eq("slotId", slot._id)).first();
    if (holder) {
      if (holder.userId === user._id) return null;
      throw new ConvexError({ code: "CONFLICT", message: "Someone has just booked that time. Please pick another." });
    }
    // One interview per cohort: picking a new time moves the existing booking.
    const previous = await myBooking(ctx, user._id, slot.cohortId);
    if (previous) await ctx.db.delete("interviewBookings", previous._id);
    await ctx.db.insert("interviewBookings", { slotId: slot._id, cohortId: slot.cohortId, userId: user._id });

    const cohort = await ctx.db.get("cohorts", slot.cohortId);
    const who = user.name ?? user.displayName ?? "A student";
    await notifyAdmins(ctx, previous ? "Interview moved" : "Interview booked", `${who} ${previous ? "moved their interview to" : "booked"} ${describe(slot.startsAt)} for ${cohort?.name ?? "a cohort"}.`);
    return null;
  },
});

export const cancel = mutation({
  args: { cohortId: v.id("cohorts") },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const booking = await myBooking(ctx, user._id, args.cohortId);
    if (!booking) return null;
    const slot = await ctx.db.get("interviewSlots", booking.slotId);
    await ctx.db.delete("interviewBookings", booking._id);
    const cohort = await ctx.db.get("cohorts", args.cohortId);
    const when = slot ? describe(slot.startsAt) : "their slot";
    await notifyAdmins(ctx, "Interview cancelled", `${user.name ?? user.displayName ?? "A student"} cancelled ${when} for ${cohort?.name ?? "a cohort"}.`);
    return null;
  },
});

// The student's next interview anywhere, for the dashboard card.
export const myNext = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireViewer(ctx);
    const bookings = await ctx.db.query("interviewBookings").withIndex("by_user", (q) => q.eq("userId", user._id)).take(20);
    // Keep the card up until an hour after the start so a late joiner still finds the link.
    const cutoff = new Date(Date.now() - 60 * 60 * 1000).toISOString();
    let best: { startsAt: string; durationMinutes: number; location: string | null; sharedAt: string | null; cohortId: Id<"cohorts">; cohortName: string } | null = null;
    for (const b of bookings) {
      const slot = await ctx.db.get("interviewSlots", b.slotId);
      if (!slot || slot.startsAt < cutoff) continue;
      if (best && best.startsAt <= slot.startsAt) continue;
      const cohort = await ctx.db.get("cohorts", b.cohortId);
      best = { startsAt: slot.startsAt, durationMinutes: slot.durationMinutes, location: b.link ?? slot.location ?? null, sharedAt: b.sharedAt ?? null, cohortId: b.cohortId, cohortName: cohort?.name ?? "Cohort" };
    }
    return best;
  },
});

// ---------- Admins ----------

const isWebLink = (s: string) => {
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:";
  } catch {
    return false;
  }
};

// One click: send the meeting link to the booked student (dashboard, notification and email).
export const shareLink = mutation({
  args: { slotId: v.id("interviewSlots"), link: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const slot = await ctx.db.get("interviewSlots", args.slotId);
    if (!slot) throw new ConvexError({ code: "NOT_FOUND", message: "Interview time not found" });
    const booking = await ctx.db.query("interviewBookings").withIndex("by_slot", (q) => q.eq("slotId", slot._id)).first();
    if (!booking) throw bad("No one has booked this time yet");
    const link = (args.link ?? booking.link ?? slot.location ?? "").trim().slice(0, 500);
    if (!link) throw bad("Add a meeting link first");
    if (!isWebLink(link)) throw bad("The meeting link must start with https://");
    await ctx.db.patch("interviewBookings", booking._id, { link, sharedAt: new Date().toISOString() });
    const cohort = await ctx.db.get("cohorts", slot.cohortId);
    await notify(
      ctx,
      booking.userId,
      "reviews",
      "Your interview link is ready",
      `Your admission interview for ${cohort?.name ?? "your cohort"} is on ${describe(slot.startsAt)}. Join here: ${link}`,
      "/dashboard",
      admin.name ?? admin.displayName ?? "School of Purpose",
    );
    return null;
  },
});

export const listForCohort = query({
  args: { cohortId: v.id("cohorts") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const slots = await ctx.db
      .query("interviewSlots")
      .withIndex("by_cohort_and_startsAt", (q) => q.eq("cohortId", args.cohortId))
      .take(MAX_SLOTS_PER_COHORT);
    const bookings = await ctx.db
      .query("interviewBookings")
      .withIndex("by_cohort", (q) => q.eq("cohortId", args.cohortId))
      .take(MAX_SLOTS_PER_COHORT * 2);
    const bySlot = new Map(bookings.map((b) => [b.slotId, b]));
    return await Promise.all(
      slots.map(async (s) => {
        const booking = bySlot.get(s._id);
        const student = booking ? await ctx.db.get("users", booking.userId) : null;
        return {
          ...s,
          sharedLink: booking?.link ?? null,
          sharedAt: booking?.sharedAt ?? null,
          student: student ? { name: student.name ?? student.displayName ?? "Student", email: student.email ?? null, whatsapp: student.whatsapp ?? null } : null,
        };
      }),
    );
  },
});

export const addSlots = mutation({
  args: {
    cohortId: v.id("cohorts"),
    startsAt: v.array(v.string()),
    durationMinutes: v.number(),
    location: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const cohort = await ctx.db.get("cohorts", args.cohortId);
    if (!cohort) throw new ConvexError({ code: "NOT_FOUND", message: "Cohort not found" });
    if (!DURATIONS.includes(args.durationMinutes)) throw bad("Pick a length from the list");
    if (args.startsAt.length === 0 || args.startsAt.length > 20) throw bad("Add between 1 and 20 times at once");
    const now = Date.now();
    const times = args.startsAt.map((t) => {
      const ms = Date.parse(t);
      if (Number.isNaN(ms)) throw bad("One of the times is not valid");
      if (ms <= now) throw bad("Interview times must be in the future");
      return new Date(ms).toISOString();
    });
    const existing = await ctx.db
      .query("interviewSlots")
      .withIndex("by_cohort_and_startsAt", (q) => q.eq("cohortId", args.cohortId))
      .take(MAX_SLOTS_PER_COHORT + 1);
    if (existing.length + times.length > MAX_SLOTS_PER_COHORT) throw bad(`A cohort can have up to ${MAX_SLOTS_PER_COHORT} interview times`);
    const already = new Set(existing.map((s) => s.startsAt));
    const location = args.location?.trim().slice(0, 300) || undefined;
    let added = 0;
    for (const startsAt of new Set(times)) {
      if (already.has(startsAt)) continue;
      await ctx.db.insert("interviewSlots", { cohortId: args.cohortId, startsAt, durationMinutes: args.durationMinutes, location });
      added++;
    }
    return added;
  },
});

export const removeSlot = mutation({
  args: { slotId: v.id("interviewSlots") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const slot = await ctx.db.get("interviewSlots", args.slotId);
    if (!slot) return null;
    const booking = await ctx.db.query("interviewBookings").withIndex("by_slot", (q) => q.eq("slotId", slot._id)).first();
    if (booking) {
      await ctx.db.delete("interviewBookings", booking._id);
      await notify(ctx, booking.userId, "reviews", "Interview time cancelled", `The school cancelled your interview on ${describe(slot.startsAt)}. Please pick a new time.`, `/admissions/apply/${slot.cohortId}`);
    }
    await ctx.db.delete("interviewSlots", slot._id);
    return null;
  },
});
