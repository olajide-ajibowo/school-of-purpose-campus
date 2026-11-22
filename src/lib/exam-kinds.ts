import { BookOpenCheck, GraduationCap, PenLine, type LucideIcon } from "lucide-react";
import type { ExamKind } from "@/convex/lib/examKinds.ts";

export { EXAM_KINDS, EXAM_KIND_LIST, type ExamKind } from "@/convex/lib/examKinds.ts";

export const KIND_UI: Record<ExamKind, { icon: LucideIcon; blurb: string; tone: string }> = {
  classwork: { icon: BookOpenCheck, blurb: "At least 20 auto-marked questions on what was taught in this course.", tone: "bg-secondary text-secondary-foreground" },
  assignment: { icon: PenLine, blurb: "Essay or group work that applies the teaching. Marked by a lecturer.", tone: "bg-chart-3/15 text-foreground" },
  final: { icon: GraduationCap, blurb: "Taken at the end of the whole curriculum. Draws on every course.", tone: "bg-primary text-primary-foreground" },
};

export const TYPE_LABEL = {
  single: "Multiple choice",
  multi: "Several answers",
  truefalse: "True or false",
  short: "Short answer",
  essay: "Essay",
} as const;
