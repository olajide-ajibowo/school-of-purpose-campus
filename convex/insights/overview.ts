import { ConvexError, v } from "convex/values";
import { query } from "../_generated/server";
import { requireAdmin } from "../lib/auth.ts";

const CAP = 5000;
const DAY_MS = 86_400_000;
const MAX_DAYS = 366;

// Local calendar day (YYYY-MM-DD) of a timestamp, using the viewer's offset so days match what they see.
function dayKey(ms: number, offsetMin: number): string {
  return new Date(ms - offsetMin * 60_000).toISOString().slice(0, 10);
}

// Reads one table's rows created in the range, flagging when the cap cut the list short.
function bounded<T>(rows: T[]): { rows: T[]; capped: boolean } {
  return { rows: rows.slice(0, CAP), capped: rows.length > CAP };
}

function levelToStage(level: number): number {
  return level >= 100 ? Math.round(level / 100) : level;
}

export const overview = query({
  args: { from: v.number(), to: v.number(), tzOffsetMin: v.number() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    if (args.to <= args.from || args.to - args.from > MAX_DAYS * DAY_MS) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Choose a range of up to one year" });
    }
    const signups = bounded(await ctx.db.query("users").withIndex("by_creation_time", (q) => q.gte("_creationTime", args.from).lt("_creationTime", args.to)).take(CAP + 1));
    const progress = bounded(await ctx.db.query("lessonProgress").withIndex("by_creation_time", (q) => q.gte("_creationTime", args.from).lt("_creationTime", args.to)).take(CAP + 1));
    const attendance = bounded(await ctx.db.query("attendance").withIndex("by_creation_time", (q) => q.gte("_creationTime", args.from).lt("_creationTime", args.to)).take(CAP + 1));
    const attempts = bounded(await ctx.db.query("examAttempts").withIndex("by_creation_time", (q) => q.gte("_creationTime", args.from).lt("_creationTime", args.to)).take(CAP + 1));
    const certs = bounded(await ctx.db.query("certificates").withIndex("by_creation_time", (q) => q.gte("_creationTime", args.from).lt("_creationTime", args.to)).take(CAP + 1));

    // Pass rates by stage: attempts are matched to their exam's course level.
    const examIds = [...new Set(attempts.rows.map((a) => a.examId))];
    const stageOfExam = new Map<string, number>();
    for (const id of examIds) {
      const exam = await ctx.db.get("exams", id);
      const course = exam ? await ctx.db.get("courses", exam.courseId) : null;
      if (course) stageOfExam.set(id, levelToStage(course.level));
    }
    const stages = [1, 2, 3, 4].map((n) => ({ stage: n, graded: 0, passed: 0 }));
    for (const a of attempts.rows) {
      const s = stages.find((x) => x.stage === stageOfExam.get(a.examId));
      if (s && a.status === "graded") {
        s.graded += 1;
        if (a.passed) s.passed += 1;
      }
    }

    // Daily series.
    const days = new Map<string, { day: string; signups: number; active: number; lessons: number; certificates: number }>();
    for (let t = args.from; t < args.to; t += DAY_MS) {
      const k = dayKey(t, args.tzOffsetMin);
      days.set(k, { day: k, signups: 0, active: 0, lessons: 0, certificates: 0 });
    }
    const activeByDay = new Map<string, Set<string>>();
    const touch = (ms: number, userId: string) => {
      const k = dayKey(ms, args.tzOffsetMin);
      if (!activeByDay.has(k)) activeByDay.set(k, new Set());
      activeByDay.get(k)?.add(userId);
    };
    for (const u of signups.rows) {
      const d = days.get(dayKey(u._creationTime, args.tzOffsetMin));
      if (d) d.signups += 1;
    }
    for (const p of progress.rows) {
      const d = days.get(dayKey(p._creationTime, args.tzOffsetMin));
      if (d) d.lessons += 1;
      touch(p._creationTime, p.userId);
    }
    for (const a of attendance.rows) touch(a._creationTime, a.userId);
    for (const a of attempts.rows) touch(a._creationTime, a.userId);
    for (const c of certs.rows) {
      const d = days.get(dayKey(c._creationTime, args.tzOffsetMin));
      if (d) d.certificates += 1;
    }
    for (const [k, set] of activeByDay) {
      const d = days.get(k);
      if (d) d.active = set.size;
    }
    const allActive = new Set<string>([
      ...progress.rows.map((p) => p.userId),
      ...attendance.rows.map((a) => a.userId),
      ...attempts.rows.map((a) => a.userId),
    ]);

    return {
      totals: {
        signups: signups.rows.length,
        activeStudents: allActive.size,
        lessonsCompleted: progress.rows.length,
        certificates: certs.rows.length,
        examsGraded: stages.reduce((n, s) => n + s.graded, 0),
      },
      stages,
      series: [...days.values()],
      capped: signups.capped || progress.capped || attendance.capped || attempts.capped || certs.capped,
    };
  },
});
