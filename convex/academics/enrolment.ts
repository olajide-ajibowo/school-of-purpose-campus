import { unitTally } from "../lib/lessonCount.ts";
import { v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { requireAdmin, getViewer } from "../lib/auth.ts";
import { liveCourses, liveLessons } from "../lib/visibility.ts";

export const openCohorts = query({
  args: {},
  handler: async (ctx) => {
    const cohorts = await ctx.db
      .query("cohorts")
      .withIndex("by_isOpen", (q) => q.eq("isOpen", true))
      .take(50);
    return await Promise.all(
      cohorts.map(async (cohort) => {
        const programme = await ctx.db.get("programmes", cohort.programmeId);
        const taken = await ctx.db
          .query("enrolments")
          .withIndex("by_cohort", (q) => q.eq("cohortId", cohort._id))
          .take(cohort.capacity + 1);
        return {
          cohort,
          programme,
          seatsLeft: Math.max(0, cohort.capacity - taken.length),
        };
      }),
    );
  },
});

// Joining a cohort happens through the admission form (academics/admission:submit).

export const myEnrolments = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    // A withdrawn place (declined, withdrawn, or left to repeat with a later intake) is no longer the student's programme.
    const enrolments = (await ctx.db
      .query("enrolments")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(20)).filter((e) => e.status !== "withdrawn");
    const progress = await ctx.db
      .query("lessonProgress")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(1000);
    const doneIds = new Set(progress.map((p) => p.lessonId));
    return await Promise.all(
      enrolments.map(async (enrolment) => {
        const programme = await ctx.db.get("programmes", enrolment.programmeId);
        const cohort = await ctx.db.get("cohorts", enrolment.cohortId);
        const courses = await liveCourses(ctx, enrolment.programmeId);
        let total = 0;
        let done = 0;
        for (const course of courses) {
          const t = unitTally(await liveLessons(ctx, course._id), doneIds);
          total += t.total;
          done += t.done;
        }
        return { enrolment, programme, cohort, totalLessons: total, doneLessons: done };
      }),
    );
  },
});

export const listCohorts = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const cohorts = await ctx.db.query("cohorts").take(100);
    return await Promise.all(
      cohorts.map(async (cohort) => {
        const programme = await ctx.db.get("programmes", cohort.programmeId);
        const enrolments = await ctx.db
          .query("enrolments")
          .withIndex("by_cohort", (q) => q.eq("cohortId", cohort._id))
          .take(500);
        return { cohort, programmeTitle: programme?.title ?? "", enrolled: enrolments.length };
      }),
    );
  },
});

export const createCohort = mutation({
  args: {
    programmeId: v.id("programmes"),
    name: v.string(),
    startDate: v.string(),
    endDate: v.string(),
    capacity: v.number(),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    return await ctx.db.insert("cohorts", { ...args, isOpen: true });
  },
});

export const setCohortOpen = mutation({
  args: { cohortId: v.id("cohorts"), isOpen: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch("cohorts", args.cohortId, { isOpen: args.isOpen });
    return null;
  },
});

export const setLessonsInOrder = mutation({
  args: { cohortId: v.id("cohorts"), lessonsInOrder: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch("cohorts", args.cohortId, { lessonsInOrder: args.lessonsInOrder });
    return null;
  },
});

export const cohortRoster = query({
  args: { cohortId: v.id("cohorts") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const enrolments = await ctx.db
      .query("enrolments")
      .withIndex("by_cohort", (q) => q.eq("cohortId", args.cohortId))
      .take(500);
    return await Promise.all(
      enrolments.map(async (enrolment) => ({
        enrolment,
        user: await ctx.db.get("users", enrolment.userId),
      })),
    );
  },
});

export const setEnrolmentStatus = mutation({
  args: {
    enrolmentId: v.id("enrolments"),
    status: v.union(
      v.literal("pending"),
      v.literal("active"),
      v.literal("completed"),
      v.literal("withdrawn"),
    ),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch("enrolments", args.enrolmentId, { status: args.status });
    return null;
  },
});
