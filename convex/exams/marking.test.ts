import { describe, expect, it } from "vitest";
import { computeResult, markQuestion, seededShuffle } from "./marking.ts";

const single = { _id: "a", type: "single" as const, options: ["x", "y"], correct: ["1"], marks: 2 };
const multi = { _id: "b", type: "multi" as const, options: ["x", "y", "z"], correct: ["0", "2"], marks: 2 };
const short = { _id: "c", type: "short" as const, options: [], correct: ["Grace"], marks: 1 };
const essay = { _id: "d", type: "essay" as const, options: [], correct: [], marks: 5 };

describe("markQuestion", () => {
  it("requires every correct multi option and nothing extra", () => {
    expect(markQuestion(multi, ["2", "0"])).toBe(2);
    expect(markQuestion(multi, ["0"])).toBe(0);
    expect(markQuestion(multi, ["0", "1", "2"])).toBe(0);
  });
  it("ignores case and spacing for short answers", () => {
    expect(markQuestion(short, ["  grace "])).toBe(1);
  });
  it("leaves essays for a person", () => {
    expect(markQuestion(essay, ["text"])).toBeNull();
  });
});

describe("computeResult", () => {
  const qs = [single, short, essay];
  it("waits for manual marking when an essay is answered", () => {
    const r = computeResult(qs, { a: ["1"], c: ["Grace"], d: ["my essay"] }, {}, 50);
    expect(r.needsManual).toBe(true);
  });
  it("totals with manual marks and applies the pass mark", () => {
    const r = computeResult(qs, { a: ["1"], c: ["Grace"], d: ["my essay"] }, { d: 1 }, 50);
    expect(r.needsManual).toBe(false);
    expect(r.score).toBe(Math.round((4 / 8) * 100));
    expect(r.passed).toBe(true);
  });
});

describe("seededShuffle", () => {
  it("is stable for the same seed", () => {
    expect(seededShuffle([1, 2, 3, 4, 5], 7)).toEqual(seededShuffle([1, 2, 3, 4, 5], 7));
  });
});
