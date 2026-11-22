import { ConvexError, v } from "convex/values";
import { query } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { getViewer, requireStaff } from "../lib/auth.ts";
import { loadCohortContext, loadStudentRecords, summarize } from "./compute.ts";
import type { StudentRecords } from "./compute.ts";
import { expectedPace } from "./standing.ts";

// Keeps the staff view inside per-request read limits for large cohorts.
const MAX_STUDENTS = 150;
const STAFF_SESSIONS = 30;

// The student's own overview: one entry per active or completed enrolment.
export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const enrolments = await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", user._id)).take(20);
    const out = [];
    for (const e of enrolments) {
      if (e.status !== "active" && e.status !== "completed") continue;
      const cohort = await ctx.db.get("cohorts", e.cohortId);
      if (!cohort) continue;
      const cc = await loadCohortContext(ctx, cohort);
      const summary = summarize(cc, await loadStudentRecords(ctx, user._id, cc));
      const nextCourse = summary.courses.rows.find((c) => c.hasNext) ?? null;
      out.push({
        enrolmentId: e._id,
        status: e.status,
        cohortName: cohort.name,
        programmeTitle: cc.programmeTitle,
        endDate: cohort.endDate,
        ...summary,
        next: {
          course: nextCourse ? { _id: nextCourse.courseId, title: nextCourse.title } : null,
          exam: summary.exams.untried,
          session: cc.nextSession ? { _id: cc.nextSession._id, title: cc.nextSession.title, startsAt: cc.nextSession.startsAt } : null,
        },
      });
    }
    return out;
  },
});

// Cohorts staff can pick in the Progress tab, newest first.
export const cohortOptions = query({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    const cohorts = await ctx.db.query("cohorts").order("desc").take(100);
    return await Promise.all(
      cohorts.map(async (c) => ({ _id: c._id, name: c.name, programmeTitle: (await ctx.db.get("programmes", c.programmeId))?.title ?? "" })),
    );
  },
});

// Every active student in a cohort with their standing, most at risk first.
export const cohortStanding = query({
  args: { cohortId: v.id("cohorts") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const cohort = await ctx.db.get("cohorts", args.cohortId);
    if (!cohort) throw new ConvexError({ code: "NOT_FOUND", message: "Cohort not found" });
    const cc = await loadCohortContext(ctx, cohort, STAFF_SESSIONS);
    const enrolments = (await ctx.db.query("enrolments").withIndex("by_cohort", (q) => q.eq("cohortId", cohort._id)).take(500))
      .filter((e) => e.status === "active")
      .slice(0, MAX_STUDENTS);

    // Load attendance and exam attempts per class / exam once, instead of per student.
    const attendanceBySession = await Promise.all(
      cc.pastSessions.map((s) => ctx.db.query("attendance").withIndex("by_session", (q) => q.eq("sessionId", s._id)).take(500)),
    );
    const attemptsByExam = await Promise.all(
      cc.exams.map((e) => ctx.db.query("examAttempts").withIndex("by_exam", (q) => q.eq("examId", e._id)).take(1000)),
    );
    const attendance = new Map<Id<"users">, Map<Id<"sessions">, Doc<"attendance">>>();
    for (const row of attendanceBySession.flat()) {
      const m = attendance.get(row.userId) ?? new Map<Id<"sessions">, Doc<"attendance">>();
      m.set(row.sessionId, row);
      attendance.set(row.userId, m);
    }
    const attempts = new Map<Id<"users">, Doc<"examAttempts">[]>();
    for (const a of attemptsByExam.flat()) attempts.set(a.userId, [...(attempts.get(a.userId) ?? []), a]);

    const students = await Promise.all(
      enrolments.map(async (e) => {
        const user = await ctx.db.get("users", e.userId);
        const progress = await ctx.db.query("lessonProgress").withIndex("by_user", (q) => q.eq("userId", e.userId)).take(500);
        const records: StudentRecords = {
          doneLessons: new Set(progress.map((p) => p.lessonId)),
          lessonTimes: progress.map((p) => p._creationTime),
          attendance: attendance.get(e.userId) ?? new Map(),
          attempts: attempts.get(e.userId) ?? [],
        };
        const s = summarize(cc, records);
        return {
          userId: e.userId,
          name: user?.displayName ?? user?.name ?? user?.email ?? "Student",
          email: user?.email ?? null,
          lessonsPct: s.lessons.pct,
          attendancePct: s.attendance.pct,
          examAvg: s.exams.avg,
          lastActive: s.lastActive,
          status: s.standing.status,
          reasons: s.standing.reasons,
        };
      }),
    );
    const rank = { behind: 0, watch: 1, on_track: 2 } as const;
    students.sort((a, b) => rank[a.status] - rank[b.status] || a.lessonsPct - b.lessonsPct || a.name.localeCompare(b.name));
    return {
      cohortName: cohort.name,
      programmeTitle: cc.programmeTitle,
      expectedPct: expectedPace(cohort.startDate, cohort.endDate, cc.now),
      totalLessons: cc.totalLessons,
      truncated: enrolments.length === MAX_STUDENTS,
      students,
    };
  },
});
