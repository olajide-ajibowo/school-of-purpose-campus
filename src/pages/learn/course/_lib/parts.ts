import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { kindInfo } from "@/lib/lesson-kinds.ts";

const CODE_PREFIX = /^\d+(?:\.\d+)+\s+/;

// Part titles are stored as "1.1.1 Everybody Is Born Pregnant" / "1.1.1 Lesson notes".
// Under a lesson heading the code (and a repeated lesson title) is noise, so show the short part name.
export function partLabel(lesson: Doc<"lessons">, unitTitle: string | null | undefined): string {
  if (!unitTitle) return lesson.title;
  const rest = lesson.title.replace(CODE_PREFIX, "").trim();
  if (!rest || rest.toLowerCase() === unitTitle.trim().toLowerCase()) return kindInfo(lesson.kind).label;
  return rest;
}
