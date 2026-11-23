import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "../_generated/server";
import { getViewer, requireStaff } from "../lib/auth.ts";
import { scheduleClassReminder } from "../lib/push.ts";
import { deleteClassData } from "./classroom.ts";
import { normaliseMeetingLink } from "./meetingLink.ts";
import { placeOpens } from "../lib/access.ts";

export const mySchedule = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const enrolments = await ctx.db
      .query("enrolments")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(20);
    const active = enrolments.filter((e) => e.status === "active");
    // Show sessions that started up to 3 hours ago so a running class stays joinable.
    const from = new Date(Date.now() - 3 * 3600 * 1000).toISOString();
    const lists = await Promise.all(
      active.map((e) =>
        ctx.db
          .query("sessions")
          .withIndex("by_cohort_and_startsAt", (q) =>
            q.eq("cohortId", e.cohortId).gte("startsAt", from),
          )
          .take(30),
      ),
    );
    return lists.flat().sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  },
});

export const listForCohort = query({
  args: { cohortId: v.id("cohorts") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    return await ctx.db
      .query("sessions")
      .withIndex("by_cohort_and_startsAt", (q) =>
        q.eq("cohortId", args.cohortId),
      )
      .order("desc")
      .take(100);
  },
});

export const createSession = mutation({
  args: {
    cohortId: v.id("cohorts"),
    courseId: v.optional(v.id("courses")),
    title: v.string(),
    lecturerName: v.string(),
    startsAt: v.string(),
    durationMin: v.number(),
    notes: v.optional(v.string()),
    // Empty or missing means the class runs in the in-app classroom.
    meetingUrl: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    if (!args.title.trim() || Number.isNaN(Date.parse(args.startsAt))) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Add a title and a valid start time." });
    }
    if (!(args.durationMin >= 15 && args.durationMin <= 480)) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Classes run from 15 minutes to 8 hours." });
    }
    const sessionId = await ctx.db.insert("sessions", { ...args, meetingUrl: checkedLink(args.meetingUrl) });
    await scheduleClassReminder(ctx, sessionId, args.startsAt);
    return sessionId;
  },
});

function checkedLink(raw: string | undefined): string | undefined {
  if (!raw?.trim()) return undefined;
  const link = normaliseMeetingLink(raw);
  if (!link) {
    throw new ConvexError({ code: "BAD_REQUEST", message: "That meeting link does not look right. Paste the full link, starting with https://" });
  }
  return link;
}

// Switch an existing class between a meeting link and the in-app classroom (empty link).
export const setMeetingLink = mutation({
  args: { sessionId: v.id("sessions"), meetingUrl: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const session = await ctx.db.get("sessions", args.sessionId);
    if (!session) throw new ConvexError({ code: "NOT_FOUND", message: "Class not found" });
    await ctx.db.patch("sessions", args.sessionId, { meetingUrl: checkedLink(args.meetingUrl) });
    return null;
  },
});

// Staff: add, change or clear the recording link of a class. An empty link clears it.
export const setRecordingUrl = mutation({
  args: { sessionId: v.id("sessions"), recordingUrl: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const session = await ctx.db.get("sessions", args.sessionId);
    if (!session) throw new ConvexError({ code: "NOT_FOUND", message: "Class not found" });
    const raw = args.recordingUrl.trim();
    await ctx.db.patch("sessions", args.sessionId, { recordingUrl: raw ? checkedLink(raw) : undefined });
    return null;
  },
});

// Classes from the last 120 days for the student's cohorts, newest first, with whether a recording exists.
export const myPast = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const enrolments = await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", user._id)).take(20);
    const active = enrolments.filter((e) => e.status === "active" || e.status === "completed");
    const now = Date.now();
    const from = new Date(now - 120 * 86_400_000).toISOString();
    const lists = await Promise.all(active.map((e) =>
      ctx.db.query("sessions").withIndex("by_cohort_and_startsAt", (q) => q.eq("cohortId", e.cohortId).gte("startsAt", from).lte("startsAt", new Date(now).toISOString())).order("desc").take(40),
    ));
    const past = lists.flat().filter((s) => new Date(s.startsAt).getTime() + s.durationMin * 60_000 < now);
    past.sort((a, b) => b.startsAt.localeCompare(a.startsAt));
    return await Promise.all(past.slice(0, 40).map(async (s) => {
      const uploads = await ctx.db.query("classRecordings").withIndex("by_session", (q) => q.eq("sessionId", s._id)).take(1);
      const att = await ctx.db.query("attendance").withIndex("by_user_and_session", (q) => q.eq("userId", user._id).eq("sessionId", s._id)).first();
      return {
        _id: s._id, title: s.title, startsAt: s.startsAt, durationMin: s.durationMin, lecturerName: s.lecturerName,
        hasRecording: !!s.recordingUrl || uploads.length > 0, recordingUrl: s.recordingUrl ?? null,
        attended: !!att && (att.status ?? "present") !== "absent",
      };
    }));
  },
});

// Records attendance when a student taps through to an outside meeting link.
export const recordLinkJoin = mutation({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Please sign in" });
    const session = await ctx.db.get("sessions", args.sessionId);
    if (!session?.meetingUrl) throw new ConvexError({ code: "NOT_FOUND", message: "Class not found" });
    const isStaff = user.role === "lecturer" || user.role === "admin" || user.role === "owner";
    if (!isStaff) {
      const enrolment = await ctx.db
        .query("enrolments")
        .withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id).eq("cohortId", session.cohortId))
        .unique();
      if (!enrolment || enrolment.status !== "active" || !(await placeOpens(ctx, enrolment))) {
        throw new ConvexError({ code: "FORBIDDEN", message: "This class is not available to you." });
      }
    }
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_user_and_session", (q) => q.eq("userId", user._id).eq("sessionId", args.sessionId))
      .first();
    if (!existing) {
      await ctx.db.insert("attendance", { sessionId: args.sessionId, userId: user._id, joinedAt: new Date().toISOString() });
    }
    return session.meetingUrl;
  },
});

export const deleteSession = mutation({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    await deleteClassData(ctx, args.sessionId);
    await ctx.db.delete("sessions", args.sessionId);
    return null;
  },
});

export const getSession = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const session = await ctx.db.get("sessions", args.sessionId);
    if (!session) return null;
    const isStaff =
      user.role === "lecturer" || user.role === "admin" || user.role === "owner";
    if (!isStaff) {
      const enrolment = await ctx.db
        .query("enrolments")
        .withIndex("by_user_and_cohort", (q) =>
          q.eq("userId", user._id).eq("cohortId", session.cohortId),
        )
        .unique();
      if (!enrolment || enrolment.status !== "active" || !(await placeOpens(ctx, enrolment))) return null;
    }
    return session;
  },
});

export const recordJoin = internalMutation({
  args: {
    sessionId: v.id("sessions"),
    userId: v.id("users"),
    mode: v.union(v.literal("camera"), v.literal("avatar"), v.literal("audio")),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_user_and_session", (q) =>
        q.eq("userId", args.userId).eq("sessionId", args.sessionId),
      )
      .first();
    if (!existing) {
      await ctx.db.insert("attendance", {
        sessionId: args.sessionId,
        userId: args.userId,
        joinedAt: new Date().toISOString(),
        mode: args.mode,
      });
    }
    return null;
  },
});

export const attendanceFor = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const rows = await ctx.db
      .query("attendance")
      .withIndex("by_session", (q) => q.eq("sessionId", args.sessionId))
      .take(300);
    return await Promise.all(
      rows.map(async (row) => ({
        row,
        user: await ctx.db.get("users", row.userId),
      })),
    );
  },
});

// Everyone enrolled in the class's cohort, with any register entry already marked.
export const register = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const session = await ctx.db.get("sessions", args.sessionId);
    if (!session) return [];
    const enrolments = await ctx.db
      .query("enrolments")
      .withIndex("by_cohort", (q) => q.eq("cohortId", session.cohortId))
      .take(300);
    const rows = await Promise.all(
      enrolments
        .filter((e) => e.status === "active")
        .map(async (e) => {
          const user = await ctx.db.get("users", e.userId);
          const entry = await ctx.db
            .query("attendance")
            .withIndex("by_user_and_session", (q) => q.eq("userId", e.userId).eq("sessionId", args.sessionId))
            .first();
          return {
            userId: e.userId,
            name: user?.name ?? user?.email ?? "Student",
            status: entry ? (entry.status ?? "present") : null,
            participation: entry?.participation ?? null,
            joined: entry !== null,
          };
        }),
    );
    return rows.sort((a, b) => a.name.localeCompare(b.name));
  },
});

export const markAttendance = mutation({
  args: {
    sessionId: v.id("sessions"),
    userId: v.id("users"),
    status: v.union(v.literal("present"), v.literal("late"), v.literal("absent"), v.literal("excused")),
    participation: v.optional(v.number()),
  },
  handler: async (ctx, args) => {
    const staff = await requireStaff(ctx);
    if (args.participation !== undefined && !(args.participation >= 0 && args.participation <= 100)) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Participation must be 0 to 100" });
    }
    const existing = await ctx.db
      .query("attendance")
      .withIndex("by_user_and_session", (q) => q.eq("userId", args.userId).eq("sessionId", args.sessionId))
      .first();
    const patch = { status: args.status, participation: args.participation, markedBy: staff._id };
    if (existing) {
      await ctx.db.patch("attendance", existing._id, patch);
    } else {
      await ctx.db.insert("attendance", { sessionId: args.sessionId, userId: args.userId, joinedAt: new Date().toISOString(), ...patch });
    }
    return null;
  },
});
