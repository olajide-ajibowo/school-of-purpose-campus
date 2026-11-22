import type { Doc } from "../_generated/dataModel";

export type ExamKind = "classwork" | "assignment" | "final";

type KindRule = {
  label: string;
  plural: string;
  minQuestions: number;
  // Question types allowed in this kind of exam.
  types: Doc<"questionBank">["type"][];
  defaults: { durationMin: number; passMark: number; maxAttempts: number };
};

export const EXAM_KINDS: Record<ExamKind, KindRule> = {
  classwork: {
    label: "Class work",
    plural: "Class work",
    minQuestions: 20,
    types: ["single", "multi", "truefalse", "short"],
    defaults: { durationMin: 30, passMark: 80, maxAttempts: 2 },
  },
  assignment: {
    label: "Assignment",
    plural: "Assignments",
    minQuestions: 1,
    types: ["essay"],
    defaults: { durationMin: 0, passMark: 60, maxAttempts: 1 },
  },
  final: {
    label: "Final exam",
    plural: "Final exams",
    minQuestions: 10,
    types: ["single", "multi", "truefalse", "short", "essay"],
    defaults: { durationMin: 90, passMark: 80, maxAttempts: 1 },
  },
};

export const EXAM_KIND_LIST: ExamKind[] = ["classwork", "assignment", "final"];

// Older questions and exams have no kind and were all class work.
export const kindOfExam = (e: Pick<Doc<"exams">, "kind">): ExamKind => e.kind ?? "classwork";
export const kindOfQuestion = (q: Pick<Doc<"questionBank">, "bucket">): ExamKind => q.bucket ?? "classwork";

// The school asked for questions to be asked directly, never "according to the book...".
const REFERENCE_LEAD = /^\s*(according to|as (stated|taught|described|mentioned|explained) in|based on|in|from)\s+(the|this|our)\s+(book|text|passage|lesson|reading|material|chapter|course|author|teaching)[^,:]*[,:]\s*/i;

export function cleanPrompt(prompt: string): string {
  const stripped = prompt.trim().replace(REFERENCE_LEAD, "");
  if (!stripped) return "";
  return stripped.charAt(0).toUpperCase() + stripped.slice(1);
}

export const normalizePrompt = (p: string) => p.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

// Book titles the school uploads, plus wording that points students to a source instead of asking directly.
const CITATION =
  /\b(chapters?\s*\d+|lessons?\s*\d+|page\s*\d+|according to|the book|this book|the author|the text says|the preface|everybody is born pregnant|(?:in|of|from) prophetic blueprint|formed in brokenness)\b|\bin the [a-z ]{0,30}chapter\b|\bthe book's\b/i;

export const citesSource = (text: string) => CITATION.test(text);
