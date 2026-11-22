import type { QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";

// Students only ever see published courses and lessons. Staff see everything.
export const courseIsLive = (c: Doc<"courses">): boolean => !c.draft && c.section !== "archive";
export const lessonIsLive = (l: Doc<"lessons">): boolean => !l.draft;

// Published courses in a programme, in phase order. Used for student progress, grades and certificates.
export async function liveCourses(ctx: QueryCtx, programmeId: Id<"programmes">, limit = 200): Promise<Doc<"courses">[]> {
  const rows = await ctx.db.query("courses").withIndex("by_programme", (q) => q.eq("programmeId", programmeId)).take(limit);
  return rows.filter(courseIsLive).sort((a, b) => a.level - b.level || a.order - b.order);
}

export async function liveLessons(ctx: QueryCtx, courseId: Id<"courses">, limit = 200): Promise<Doc<"lessons">[]> {
  const rows = await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", courseId)).take(limit);
  return rows.filter(lessonIsLive).sort((a, b) => a.order - b.order);
}
