import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { getViewer, isStaffRole, requireStaff } from "../lib/auth.ts";
import { autoStatus } from "../lib/attendanceRules.ts";

const statusV = v.union(v.literal("present"), v.literal("late"), v.literal("absent"), v.literal("excused"));

async function isRep(ctx: QueryCtx | MutationCtx, userId: Id<"users">, cohortId: Id<"cohorts">) {
  const row = await ctx.db.query("classReps").withIndex("by_user_and_cohort", (q) => q.eq("userId", userId).eq("cohortId", cohortId)).first();
  return row !== null;
}

// A row means the student tapped Join, unless it was created by someone marking the register.
// Older rows have no joinedVia: hand-marked ones carry markedBy and no classroom mode.
function didJoin(row: Doc<"attendance">) {
  if (row.joinedVia) return row.joinedVia === "link";
  return row.mode !== undefined || row.markedBy === undefined;
}

// Who may take the register for a class: staff (and grade participation) or the cohort's class rep.
async function registerAccess(ctx: QueryCtx | MutationCtx, sessionId: Id<"sessions">) {
  const user = await getViewer(ctx);
  if (!user) return null;
  const session = await ctx.db.get("sessions", sessionId);
  if (!session) return null;
  if (isStaffRole(user.role)) return { user, session, role: "staff" as const };
  if (await isRep(ctx, user._id, session.cohortId)) return { user, session, role: "rep" as const };
  return null;
}

async function requireRegister(ctx: MutationCtx, sessionId: Id<"sessions">) {
  const access = await registerAccess(ctx, sessionId);
  if (!access) throw new ConvexError({ code: "FORBIDDEN", message: "Only the lecturer or the class rep can take this register." });
  return access;
}

// Everyone active in the class's cohort, with when they tapped Join and what is marked.
// Returns null for anyone who may not take the register, so the page simply hides it.
export const forSession = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, args) => {
    const access = await registerAccess(ctx, args.sessionId);
    if (!access) return null;
    const { session } = access;
    const enrolments = (await ctx.db.query("enrolments").withIndex("by_cohort", (q) => q.eq("cohortId", session.cohortId)).take(300))
      .filter((e) => e.status === "active");
    const reps = await ctx.db.query("classReps").withIndex("by_cohort", (q) => q.eq("cohortId", session.cohortId)).take(20);
    const repIds = new Set(reps.map((r) => r.userId));
    const rows = await Promise.all(enrolments.map(async (e) => {
      const user = await ctx.db.get("users", e.userId);
      const entry = await ctx.db.query("attendance").withIndex("by_user_and_session", (q) => q.eq("userId", e.userId).eq("sessionId", args.sessionId)).first();
      const marker = entry?.markedBy ? await ctx.db.get("users", entry.markedBy) : null;
      return {
        userId: e.userId,
        name: user?.name ?? user?.email ?? "Student",
        isRep: repIds.has(e.userId),
        joinedAt: entry && didJoin(entry) ? entry.joinedAt : null,
        suggested: entry && didJoin(entry) ? autoStatus(entry.joinedAt, session.startsAt) : null,
        status: (entry?.status ?? null) as Doc<"attendance">["status"] | null,
        markedByName: marker ? (marker.name ?? "Staff") : null,
        participation: entry?.participation ?? null,
      };
    }));
    rows.sort((a, b) => a.name.localeCompare(b.name));
    return { role: access.role, cohortId: session.cohortId, startsAt: session.startsAt, durationMin: session.durationMin, rows };
  },
});

async function writeMark(
  ctx: MutationCtx,
  sessionId: Id<"sessions">,
  userId: Id<"users">,
  markerId: Id<"users">,
  patch: { status: Doc<"attendance">["status"]; participation?: number },
) {
  const existing = await ctx.db.query("attendance").withIndex("by_user_and_session", (q) => q.eq("userId", userId).eq("sessionId", sessionId)).first();
  if (existing) {
    await ctx.db.patch("attendance", existing._id, { ...patch, markedBy: markerId });
  } else {
    await ctx.db.insert("attendance", { sessionId, userId, joinedAt: new Date().toISOString(), joinedVia: "marked", ...patch, markedBy: markerId });
  }
}

async function requireCohortStudent(ctx: MutationCtx, cohortId: Id<"cohorts">, userId: Id<"users">) {
  const e = await ctx.db.query("enrolments").withIndex("by_user_and_cohort", (q) => q.eq("userId", userId).eq("cohortId", cohortId)).unique();
  if (!e || e.status !== "active") throw new ConvexError({ code: "BAD_REQUEST", message: "That student is not in this class." });
}

export const mark = mutation({
  args: { sessionId: v.id("sessions"), userId: v.id("users"), status: statusV, participation: v.optional(v.number()) },
  handler: async (ctx, args) => {
    const { user, session, role } = await requireRegister(ctx, args.sessionId);
    await requireCohortStudent(ctx, session.cohortId, args.userId);
    if (args.participation !== undefined) {
      if (role !== "staff") throw new ConvexError({ code: "FORBIDDEN", message: "Only lecturers rate participation." });
      if (!(args.participation >= 0 && args.participation <= 100)) throw new ConvexError({ code: "BAD_REQUEST", message: "Participation must be 0 to 100" });
    }
    await writeMark(ctx, args.sessionId, args.userId, user._id, { status: args.status, ...(args.participation !== undefined ? { participation: args.participation } : {}) });
    return null;
  },
});

// One tap for the common case: confirm everyone who joined, and mark the rest absent.
export const confirmJoins = mutation({
  args: { sessionId: v.id("sessions"), markOthersAbsent: v.boolean() },
  handler: async (ctx, args) => {
    const { user, session } = await requireRegister(ctx, args.sessionId);
    const enrolments = (await ctx.db.query("enrolments").withIndex("by_cohort", (q) => q.eq("cohortId", session.cohortId)).take(300))
      .filter((e) => e.status === "active");
    let confirmed = 0;
    let absent = 0;
    for (const e of enrolments) {
      const entry = await ctx.db.query("attendance").withIndex("by_user_and_session", (q) => q.eq("userId", e.userId).eq("sessionId", args.sessionId)).first();
      if (entry?.status) continue; // Already marked by hand: leave it.
      if (entry) {
        await ctx.db.patch("attendance", entry._id, { status: autoStatus(entry.joinedAt, session.startsAt), markedBy: user._id });
        confirmed += 1;
      } else if (args.markOthersAbsent) {
        await writeMark(ctx, args.sessionId, e.userId, user._id, { status: "absent" });
        absent += 1;
      }
    }
    return { confirmed, absent };
  },
});

// Class reps for a cohort. Staff appoint them; a rep can take the register for that cohort's classes.
export const reps = query({
  args: { cohortId: v.id("cohorts") },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user || !isStaffRole(user.role)) return [];
    const rows = await ctx.db.query("classReps").withIndex("by_cohort", (q) => q.eq("cohortId", args.cohortId)).take(20);
    return await Promise.all(rows.map(async (r) => {
      const u = await ctx.db.get("users", r.userId);
      return { userId: r.userId, name: u?.name ?? u?.email ?? "Student" };
    }));
  },
});

export const setRep = mutation({
  args: { cohortId: v.id("cohorts"), userId: v.id("users"), on: v.boolean() },
  handler: async (ctx, args) => {
    const staff = await requireStaff(ctx);
    const existing = await ctx.db.query("classReps").withIndex("by_user_and_cohort", (q) => q.eq("userId", args.userId).eq("cohortId", args.cohortId)).first();
    if (args.on && !existing) {
      await requireCohortStudent(ctx, args.cohortId, args.userId);
      await ctx.db.insert("classReps", { cohortId: args.cohortId, userId: args.userId, addedBy: staff._id });
    }
    if (!args.on && existing) await ctx.db.delete("classReps", existing._id);
    return null;
  },
});

// The cohorts the signed-in student is class rep for, so the Lecture Hall can offer the register.
export const myRepCohorts = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const rows = await ctx.db.query("classReps").withIndex("by_user", (q) => q.eq("userId", user._id)).take(20);
    return rows.map((r) => r.cohortId);
  },
});
