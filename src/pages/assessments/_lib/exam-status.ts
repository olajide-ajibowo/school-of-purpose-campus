import type { FunctionReturnType } from "convex/server";
import type { api } from "@/convex/_generated/api.js";

export type ExamRow = FunctionReturnType<typeof api.exams.attempts.available>[number];

export type ExamState = "passed" | "resume" | "waiting" | "retry" | "locked" | "new";

export const LEVELS = [
  { n: 1, name: "Awaken" },
  { n: 2, name: "Discover" },
  { n: 3, name: "Become" },
  { n: 4, name: "Deploy" },
] as const;

// Levels may be stored as 1-4 or 100-400.
export const levelOf = (e: ExamRow) => (e.courseLevel >= 100 ? Math.round(e.courseLevel / 100) : e.courseLevel);

export function examState(e: ExamRow): ExamState {
  if (e.attempts.some((a) => a.passed)) return "passed";
  if (e.attempts.some((a) => a.status === "in_progress")) return "resume";
  if (e.attempts.some((a) => a.status !== "graded")) return "waiting";
  if (e.attempts.length === 0) return "new";
  return e.attempts.length < e.maxAttempts ? "retry" : "locked";
}

export const bestScore = (e: ExamRow) => e.attempts.reduce<number | null>((m, a) => (a.score !== null && (m === null || a.score > m) ? a.score : m), null);
