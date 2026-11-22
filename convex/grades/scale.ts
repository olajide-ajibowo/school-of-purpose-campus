// Grading policy. Weights add up to 100. Pass mark is 80% at every level.
export const PASS_MARK = 80;

export const WEIGHTS = {
  exams: 50,
  assessments: 20,
  attendance: 20,
  participation: 10,
} as const;

export type Component = keyof typeof WEIGHTS;

// 4.0 scale. A percentage below the pass mark of 80 is graded C or lower.
export function gradeFor(percent: number): { letter: string; points: number } {
  if (percent >= 90) return { letter: "A", points: 4 };
  if (percent >= 80) return { letter: "B", points: 3 };
  if (percent >= 70) return { letter: "C", points: 2 };
  if (percent >= 60) return { letter: "D", points: 1 };
  return { letter: "F", points: 0 };
}

// Weighted total over the components that have data, so a missing component
// never counts as zero before anything has been marked.
export function weightedTotal(parts: Partial<Record<Component, number>>): number | null {
  let weight = 0;
  let sum = 0;
  for (const key of Object.keys(WEIGHTS) as Component[]) {
    const value = parts[key];
    if (value === undefined) continue;
    weight += WEIGHTS[key];
    sum += value * WEIGHTS[key];
  }
  return weight === 0 ? null : Math.round((sum / weight) * 10) / 10;
}

export function average(values: number[]): number | undefined {
  if (values.length === 0) return undefined;
  return values.reduce((a, b) => a + b, 0) / values.length;
}
