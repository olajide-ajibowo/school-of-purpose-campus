import type { QueryCtx } from "../_generated/server";
import { effectiveStatus } from "../lib/attendanceRules.ts";
import type { Doc, Id } from "../_generated/dataModel";
import { PASS_MARK } from "../grades/scale.ts";
import { assessStanding, expectedPace, percent } from "./standing.ts";
import { liveCourses, liveLessons } from "../lib/visibility.ts";

const MAX_COURSES = 100;
const MAX_LESSONS = 100;
const MAX_SESSIONS = 100;
const MAX_EXAMS = 20;

// units: the course's lessons as students see them, each a group of parts (video, notes, worksheet).
type CourseInfo = { _id: Id<"courses">; title: string; level: number; order: number; lessonIds: Id<"lessons">[]; units: Id<"lessons">[][] };

// Everything about a cohort that is the same for every student, loaded once.
export type CohortContext = {
  cohort: Doc<"cohorts">;
  programmeTitle: string;
  courses: CourseInfo[];
  totalLessons: number;
  pastSessions: Doc<"sessions">[];
  nextSession: Doc<"sessions"> | null;
  exams: Doc<"exams">[];
  now: number;
};

export async function loadCohortContext(ctx: QueryCtx, cohort: Doc<"cohorts">, sessionLimit = MAX_SESSIONS): Promise<CohortContext> {
  const now = Date.now();
  const nowIso = new Date(now).toISOString();
  const programme = await ctx.db.get("programmes", cohort.programmeId);
  const courseRows = await liveCourses(ctx, cohort.programmeId, MAX_COURSES);
  const courses = await Promise.all(
    courseRows.map(async (c) => {
      const lessons = await liveLessons(ctx, c._id, MAX_LESSONS);
      const groups = new Map<string, Id<"lessons">[]>();
      for (const l of lessons) groups.set(l.unitId ?? l._id, [...(groups.get(l.unitId ?? l._id) ?? []), l._id]);
      return { _id: c._id, title: c.title, level: c.level, order: c.order, lessonIds: lessons.map((l) => l._id), units: [...groups.values()] };
    }),
  );
  const pastSessions = await ctx.db
    .query("sessions")
    .withIndex("by_cohort_and_startsAt", (q) => q.eq("cohortId", cohort._id).lte("startsAt", nowIso))
    .order("desc")
    .take(sessionLimit);
  const nextSession = await ctx.db
    .query("sessions")
    .withIndex("by_cohort_and_startsAt", (q) => q.eq("cohortId", cohort._id).gt("startsAt", nowIso))
    .first();
  const examLists = await Promise.all(
    courses.map((c) => ctx.db.query("exams").withIndex("by_course", (q) => q.eq("courseId", c._id)).take(MAX_EXAMS)),
  );
  return {
    cohort,
    programmeTitle: programme?.title ?? "Programme",
    courses,
    totalLessons: courses.reduce((n, c) => n + c.units.length, 0),
    pastSessions,
    nextSession,
    exams: examLists.flat().filter((e) => e.published),
    now,
  };
}

// Per-student records the caller has already fetched (one way for a single student, another for a whole cohort).
export type StudentRecords = {
  doneLessons: Set<Id<"lessons">>;
  lessonTimes: number[];
  attendance: Map<Id<"sessions">, Doc<"attendance">>;
  attempts: Doc<"examAttempts">[];
};

export async function loadStudentRecords(ctx: QueryCtx, userId: Id<"users">, cc: CohortContext): Promise<StudentRecords> {
  const progress = await ctx.db.query("lessonProgress").withIndex("by_user", (q) => q.eq("userId", userId)).take(1000);
  const attendance = new Map<Id<"sessions">, Doc<"attendance">>();
  for (const s of cc.pastSessions) {
    const row = await ctx.db
      .query("attendance")
      .withIndex("by_user_and_session", (q) => q.eq("userId", userId).eq("sessionId", s._id))
      .first();
    if (row) attendance.set(s._id, row);
  }
  const attempts = (
    await Promise.all(
      cc.exams.map((e) => ctx.db.query("examAttempts").withIndex("by_user_and_exam", (q) => q.eq("userId", userId).eq("examId", e._id)).take(10)),
    )
  ).flat();
  return { doneLessons: new Set(progress.map((p) => p.lessonId)), lessonTimes: progress.map((p) => p._creationTime), attendance, attempts };
}

export function summarize(cc: CohortContext, r: StudentRecords) {
  let doneLessons = 0;
  let coursesDone = 0;
  const courseRows = cc.courses.map((c) => {
    const done = c.units.filter((u) => u.every((id) => r.doneLessons.has(id))).length;
    doneLessons += done;
    const complete = c.units.length > 0 && done === c.units.length;
    if (complete) coursesDone += 1;
    const nextLesson = c.lessonIds.findIndex((id) => !r.doneLessons.has(id));
    return { courseId: c._id, title: c.title, level: c.level, done, total: c.units.length, complete, hasNext: nextLesson >= 0 };
  });

  // Attendance: excused classes are left out; late counts half.
  let attended = 0;
  let counted = 0;
  let points = 0;
  for (const s of cc.pastSessions) {
    const row = r.attendance.get(s._id);
    const status = effectiveStatus(row, s);
    if (status === "excused") continue;
    counted += 1;
    if (status !== "absent") attended += 1;
    points += status === "present" ? 100 : status === "late" ? 50 : 0;
  }
  const attendancePct = counted ? Math.round(points / counted) : null;

  // Best graded score per exam.
  const best = new Map<Id<"exams">, number>();
  for (const a of r.attempts) {
    if (a.status !== "graded" || a.score === undefined) continue;
    best.set(a.examId, Math.max(best.get(a.examId) ?? 0, a.score));
  }
  const scores = [...best.values()];
  const examAvg = scores.length ? Math.round(scores.reduce((x, y) => x + y, 0) / scores.length) : null;
  const examsPassed = scores.filter((s) => s >= PASS_MARK).length;
  const triedExams = new Set(r.attempts.map((a) => a.examId));
  const untriedExam = cc.exams.find((e) => !triedExams.has(e._id)) ?? null;

  const lastActive = Math.max(
    -1,
    ...r.lessonTimes,
    ...[...r.attendance.values()].map((a) => Date.parse(a.joinedAt)).filter(Number.isFinite),
    ...r.attempts.map((a) => Date.parse(a.startedAt)).filter(Number.isFinite),
  );

  const lessonsPct = percent(doneLessons, cc.totalLessons);
  const expectedPct = expectedPace(cc.cohort.startDate, cc.cohort.endDate, cc.now);
  const standing = assessStanding({
    lessonsPct,
    expectedPct,
    attendancePct,
    examAvg,
    lastActive: lastActive < 0 ? null : lastActive,
    cohortStarted: Date.parse(cc.cohort.startDate) <= cc.now,
    now: cc.now,
  });

  return {
    lessons: { done: doneLessons, total: cc.totalLessons, pct: lessonsPct, expectedPct },
    courses: { done: coursesDone, total: cc.courses.length, rows: courseRows },
    attendance: { pct: attendancePct, attended, counted },
    exams: { avg: examAvg, passed: examsPassed, taken: scores.length, available: cc.exams.length, untried: untriedExam ? { _id: untriedExam._id, title: untriedExam.title } : null },
    lastActive: lastActive < 0 ? null : new Date(lastActive).toISOString(),
    standing,
  };
}
