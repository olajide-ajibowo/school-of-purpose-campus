import type { Doc } from "../_generated/dataModel";

type Question = Pick<Doc<"questionBank">, "type" | "options" | "correct" | "marks">;

const norm = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");

// Returns marks awarded, or null when a person must mark it (essays, or unanswered handled as 0).
export function markQuestion(q: Question, answer: string[] | undefined): number | null {
  if (q.type === "essay") return null;
  if (!answer || answer.length === 0) return 0;
  if (q.type === "short") {
    const given = norm(answer[0]);
    return q.correct.some((c) => norm(c) === given) ? q.marks : 0;
  }
  const a = [...answer].sort().join("|");
  const c = [...q.correct].sort().join("|");
  return a === c ? q.marks : 0;
}

export type Result = {
  marks: Record<string, number>;
  needsManual: boolean;
  score: number;
  passed: boolean;
};

// Combines automatic marks with any manual essay marks already recorded.
export function computeResult(
  questions: Array<Question & { _id: string }>,
  answers: Record<string, string[]>,
  manual: Record<string, number>,
  passMark: number,
): Result {
  const marks: Record<string, number> = {};
  let needsManual = false;
  let total = 0;
  let got = 0;
  for (const q of questions) {
    total += q.marks;
    const auto = markQuestion(q, answers[q._id]);
    if (auto !== null) {
      marks[q._id] = auto;
    } else if (manual[q._id] !== undefined) {
      marks[q._id] = manual[q._id];
    } else if (!answers[q._id]?.[0]?.trim()) {
      marks[q._id] = 0; // blank essay needs no marker
    } else {
      needsManual = true;
      continue;
    }
    got += marks[q._id];
  }
  const score = total === 0 ? 0 : Math.round((got / total) * 100);
  return { marks, needsManual, score, passed: score >= passMark };
}

// Deterministic shuffle so a student sees the same order each time they reload.
export function seededShuffle<T>(items: T[], seed: number): T[] {
  const out = [...items];
  let s = seed >>> 0 || 1;
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    const j = s % (i + 1);
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}
