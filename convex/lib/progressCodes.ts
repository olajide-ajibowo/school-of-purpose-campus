import type { QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { compareCodes } from "./curriculum.ts";
import { courseIsLive, liveLessons } from "./visibility.ts";

export type CodedCourseProgress = {
  _id: Id<"courses">;
  code: string;
  title: string;
  programmeId: Id<"programmes">;
  lessons: Doc<"lessons">[];
  total: number;
  done: number;
  complete: boolean;
  unitsTotal: number;
  unitsDone: number;
};

export async function doneLessonIds(ctx: QueryCtx, userId: Id<"users">): Promise<Set<Id<"lessons">>> {
  const rows = await ctx.db.query("lessonProgress").withIndex("by_user", (q) => q.eq("userId", userId)).take(1000);
  return new Set(rows.map((r) => r.lessonId));
}

// Live programme courses with codes (1.1 ... 4.4), in code order, with the student's progress on each.
export async function codedProgress(ctx: QueryCtx, userId: Id<"users">): Promise<CodedCourseProgress[]> {
  const courses = (await ctx.db.query("courses").take(300))
    .filter((c) => c.code && c.section !== "electives" && courseIsLive(c))
    .sort((a, b) => compareCodes(a.code!, b.code!));
  const done = await doneLessonIds(ctx, userId);
  return await Promise.all(
    courses.map(async (c) => {
      const lessons = await liveLessons(ctx, c._id, 60);
      const byUnit = new Map<string, boolean>();
      for (const l of lessons) {
        const key = l.unitId ?? l._id;
        byUnit.set(key, (byUnit.get(key) ?? true) && done.has(l._id));
      }
      const doneCount = lessons.filter((l) => done.has(l._id)).length;
      return {
        _id: c._id,
        code: c.code!,
        title: c.title,
        programmeId: c.programmeId,
        lessons,
        total: lessons.length,
        done: doneCount,
        complete: lessons.length > 0 && doneCount === lessons.length,
        unitsTotal: byUnit.size,
        unitsDone: [...byUnit.values()].filter(Boolean).length,
      };
    }),
  );
}

// A tracker item opens once the student has started the course that drafts it, or any later one.
export function hasReached(progress: CodedCourseProgress[], draftedIn: string): boolean {
  return progress.some((c) => c.done > 0 && compareCodes(c.code, draftedIn) >= 0);
}

async function activeCohort(ctx: QueryCtx, userId: Id<"users">, programmeId: Id<"programmes">) {
  const enrolments = await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", userId)).take(50);
  const e = enrolments.find((x) => x.programmeId === programmeId && (x.status === "active" || x.status === "completed"));
  return e ? await ctx.db.get("cohorts", e.cohortId) : null;
}

export async function cohortRequiresOrder(ctx: QueryCtx, userId: Id<"users">, programmeId: Id<"programmes">): Promise<boolean> {
  return Boolean((await activeCohort(ctx, userId, programmeId))?.lessonsInOrder);
}

export async function cohortStartDate(ctx: QueryCtx, userId: Id<"users">, programmeId: Id<"programmes">): Promise<string | null> {
  return (await activeCohort(ctx, userId, programmeId))?.startDate ?? null;
}

// Lessons a student cannot open yet because an earlier lesson in the programme is unfinished.
export async function lockedLessonIds(ctx: QueryCtx, userId: Id<"users">, course: Doc<"courses">): Promise<Set<Id<"lessons">>> {
  const locked = new Set<Id<"lessons">>();
  if (!(await cohortRequiresOrder(ctx, userId, course.programmeId))) return locked;
  const done = await doneLessonIds(ctx, userId);
  // Coded courses follow the programme sequence; older courses only lock within themselves.
  const sequence = course.code
    ? (await codedProgress(ctx, userId)).filter((c) => c.programmeId === course.programmeId).flatMap((c) => c.lessons)
    : await liveLessons(ctx, course._id);
  let open = true;
  for (const l of sequence) {
    if (!open) locked.add(l._id);
    if (!done.has(l._id)) open = false;
  }
  return locked;
}
