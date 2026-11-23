import { unitTally } from "./lessonCount.ts";
import type { QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { liveCourses, liveLessons } from "./visibility.ts";
import { kindOfExam } from "./examKinds.ts";

export type ProgrammeLessons = { done: number; total: number; complete: boolean };

// How many published lessons in the whole programme the student has finished.
export async function programmeLessons(ctx: QueryCtx, userId: Id<"users">, programmeId: Id<"programmes">): Promise<ProgrammeLessons> {
  const progress = await ctx.db.query("lessonProgress").withIndex("by_user", (q) => q.eq("userId", userId)).take(1000);
  const finished = new Set(progress.map((p) => p.lessonId));
  let done = 0;
  let total = 0;
  for (const course of await liveCourses(ctx, programmeId)) {
    const t = unitTally(await liveLessons(ctx, course._id), finished);
    total += t.total;
    done += t.done;
  }
  // A programme with no lessons can never be finished, so its final exam stays closed.
  return { done, total, complete: total > 0 && done === total };
}

// Final exams belong to the programme of the course they were set up from.
export async function programmeOfExam(ctx: QueryCtx, exam: Doc<"exams">): Promise<Id<"programmes"> | null> {
  return (await ctx.db.get("courses", exam.courseId))?.programmeId ?? null;
}

export const isFinalExam = (exam: Doc<"exams">) => kindOfExam(exam) === "final";
