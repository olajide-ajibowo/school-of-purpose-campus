import { query } from "./_generated/server";
import { getViewer, isAdminRole, requireStaff } from "./lib/auth.ts";
import { liveCourses, liveLessons } from "./lib/visibility.ts";

// Finds the first lesson the student has not completed, in level order.
export const continueLearning = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const enrolments = await ctx.db
      .query("enrolments")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(20);
    const progress = await ctx.db
      .query("lessonProgress")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(1000);
    const done = new Set(progress.map((p) => p.lessonId));
    for (const e of enrolments) {
      if (e.status !== "active") continue;
      const courses = await liveCourses(ctx, e.programmeId);
      for (const course of courses) {
        const lessons = await liveLessons(ctx, course._id);
        const next = lessons.find((l) => !done.has(l._id));
        if (next) {
          return {
            courseId: course._id,
            courseTitle: course.title,
            level: course.level,
            lessonTitle: next.title,
          };
        }
      }
    }
    return null;
  },
});

export const recentFeedback = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const rows = await ctx.db
      .query("submissions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .order("desc")
      .take(20);
    const graded = rows.filter((r) => r.status === "graded").slice(0, 4);
    return await Promise.all(
      graded.map(async (submission) => ({
        submission,
        title: (await ctx.db.get("assessments", submission.assessmentId))?.title ?? "Assessment",
      })),
    );
  },
});

export const staffSummary = query({
  args: {},
  handler: async (ctx) => {
    const user = await requireStaff(ctx);
    const pending = await ctx.db
      .query("submissions")
      .withIndex("by_status", (q) => q.eq("status", "submitted"))
      .take(100);
    const cohorts = await ctx.db.query("cohorts").take(100);
    const open = cohorts.filter((c) => c.isOpen).length;
    let students = 0;
    if (isAdminRole(user.role)) {
      for (const c of cohorts) {
        const rows = await ctx.db
          .query("enrolments")
          .withIndex("by_cohort", (q) => q.eq("cohortId", c._id))
          .take(500);
        students += rows.length;
      }
    }
    return {
      isAdmin: isAdminRole(user.role),
      pendingGrading: pending.length,
      cohortCount: cohorts.length,
      openCohorts: open,
      enrolments: students,
    };
  },
});

// Assessments in the student's active courses that they have not submitted yet.
export const pendingWork = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const enrolments = await ctx.db
      .query("enrolments")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(20);
    const subs = await ctx.db
      .query("submissions")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(500);
    const submitted = new Set(subs.map((s) => s.assessmentId));
    const out: { assessmentId: string; title: string; kind: string; courseId: string; courseTitle: string }[] = [];
    for (const e of enrolments.filter((x) => x.status === "active")) {
      const courses = await ctx.db
        .query("courses")
        .withIndex("by_programme", (q) => q.eq("programmeId", e.programmeId))
        .take(50);
      for (const c of courses) {
        const list = await ctx.db
          .query("assessments")
          .withIndex("by_course", (q) => q.eq("courseId", c._id))
          .take(20);
        for (const a of list) {
          if (!submitted.has(a._id) && out.length < 5) {
            out.push({ assessmentId: a._id, title: a.title, kind: a.kind, courseId: c._id, courseTitle: c.title });
          }
        }
      }
    }
    return out;
  },
});

// Resources the student opened or bookmarked most recently.
export const recentResources = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const rows = await ctx.db
      .query("resourceProgress")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(100);
    // Newest activity first (the index orders by creation, not by last opened).
    rows.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    const out = await Promise.all(
      rows.slice(0, 4).map(async (r) => {
        const res = await ctx.db.get("resources", r.resourceId);
        return res ? { _id: res._id, title: res.title, percent: r.percent } : null;
      }),
    );
    return out.filter((x): x is { _id: typeof rows[number]["resourceId"]; title: string; percent: number } => x !== null);
  },
});
