import { query } from "../_generated/server";
import { effectiveStatus } from "../lib/attendanceRules.ts";
import type { QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";
import { getViewer } from "../lib/auth.ts";
import { liveCourses } from "../lib/visibility.ts";
import { PASS_MARK, WEIGHTS, average, gradeFor, weightedTotal } from "./scale.ts";
import type { Component } from "./scale.ts";

type CourseGrade = {
  courseId: Doc<"courses">["_id"];
  title: string;
  level: number;
  parts: Partial<Record<Component, number>>;
  total: number | null;
  letter: string | null;
  points: number | null;
  passed: boolean | null;
};

async function examPercent(ctx: QueryCtx, userId: Doc<"users">["_id"], courseId: Doc<"courses">["_id"]) {
  const exams = await ctx.db.query("exams").withIndex("by_course", (q) => q.eq("courseId", courseId)).take(20);
  const bests: number[] = [];
  for (const exam of exams) {
    const attempts = await ctx.db
      .query("examAttempts")
      .withIndex("by_user_and_exam", (q) => q.eq("userId", userId).eq("examId", exam._id))
      .take(10);
    const scores = attempts.filter((a) => a.status === "graded" && a.score !== undefined).map((a) => a.score ?? 0);
    if (scores.length) bests.push(Math.max(...scores));
  }
  return average(bests);
}

async function assessmentPercent(ctx: QueryCtx, userId: Doc<"users">["_id"], courseId: Doc<"courses">["_id"]) {
  const list = await ctx.db.query("assessments").withIndex("by_course", (q) => q.eq("courseId", courseId)).take(30);
  const mine = await ctx.db.query("submissions").withIndex("by_user", (q) => q.eq("userId", userId)).take(300);
  const bests: number[] = [];
  for (const a of list) {
    const scores = mine.filter((s) => s.assessmentId === a._id && s.score !== undefined).map((s) => s.score ?? 0);
    if (scores.length) bests.push(Math.max(...scores));
  }
  return average(bests);
}

// Attendance and participation come from the lecturer's register for classes linked to the course.
async function registerPercents(
  ctx: QueryCtx,
  userId: Doc<"users">["_id"],
  cohortIds: Doc<"cohorts">["_id"][],
  courseId: Doc<"courses">["_id"],
) {
  const now = new Date().toISOString();
  const sessions: Doc<"sessions">[] = [];
  for (const cohortId of cohortIds) {
    const rows = await ctx.db
      .query("sessions")
      .withIndex("by_cohort_and_startsAt", (q) => q.eq("cohortId", cohortId).lte("startsAt", now))
      .take(200);
    sessions.push(...rows.filter((s) => s.courseId === courseId));
  }
  const attendance: number[] = [];
  const participation: number[] = [];
  for (const s of sessions) {
    const row = await ctx.db
      .query("attendance")
      .withIndex("by_user_and_session", (q) => q.eq("userId", userId).eq("sessionId", s._id))
      .first();
    const status = effectiveStatus(row, s);
    if (status === "excused") continue;
    attendance.push(status === "present" ? 100 : status === "late" ? 50 : 0);
    if (row?.participation !== undefined) participation.push(row.participation);
  }
  return { attendance: average(attendance), participation: average(participation) };
}

export const myGrades = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const enrolments = await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", user._id)).take(20);
    const active = enrolments.filter((e) => e.status === "active" || e.status === "completed");
    const courses: CourseGrade[] = [];
    // A student in two cohorts of one programme has each course counted once, across both cohorts.
    const cohortsByProgramme = new Map<string, { programmeId: (typeof active)[number]["programmeId"]; cohortIds: (typeof active)[number]["cohortId"][] }>();
    for (const e of active) {
      const row = cohortsByProgramme.get(e.programmeId) ?? { programmeId: e.programmeId, cohortIds: [] };
      row.cohortIds.push(e.cohortId);
      cohortsByProgramme.set(e.programmeId, row);
    }
    const seen = new Set<string>();
    for (const e of cohortsByProgramme.values()) {
      const list = await liveCourses(ctx, e.programmeId);
      for (const c of list) {
        if (seen.has(c._id)) continue;
        seen.add(c._id);
        const reg = await registerPercents(ctx, user._id, e.cohortIds, c._id);
        const parts: Partial<Record<Component, number>> = {};
        const exams = await examPercent(ctx, user._id, c._id);
        const assessments = await assessmentPercent(ctx, user._id, c._id);
        if (exams !== undefined) parts.exams = exams;
        if (assessments !== undefined) parts.assessments = assessments;
        if (reg.attendance !== undefined) parts.attendance = reg.attendance;
        if (reg.participation !== undefined) parts.participation = reg.participation;
        // A course is graded only once an exam or assessment result exists.
        const graded = parts.exams !== undefined || parts.assessments !== undefined;
        const total = graded ? weightedTotal(parts) : null;
        const g = total === null ? null : gradeFor(total);
        courses.push({
          courseId: c._id,
          title: c.title,
          level: c.level,
          parts,
          total,
          letter: g?.letter ?? null,
          points: g?.points ?? null,
          passed: total === null ? null : total >= PASS_MARK,
        });
      }
    }
    courses.sort((a, b) => a.level - b.level);
    const levels = [...new Set(courses.map((c) => c.level))].map((level) => {
      const graded = courses.filter((c) => c.level === level && c.points !== null);
      return { level, gpa: graded.length ? round2(graded.reduce((s, c) => s + (c.points ?? 0), 0) / graded.length) : null, gradedCourses: graded.length };
    });
    const allGraded = courses.filter((c) => c.points !== null);
    const cgpa = allGraded.length ? round2(allGraded.reduce((s, c) => s + (c.points ?? 0), 0) / allGraded.length) : null;
    return { courses, levels, cgpa, passMark: PASS_MARK, weights: WEIGHTS };
  },
});

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
