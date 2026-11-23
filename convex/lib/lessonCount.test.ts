import { describe, expect, it } from "vitest";
import type { Doc, Id } from "../_generated/dataModel";
import { unitTally } from "./lessonCount.ts";

const part = (id: string, unit?: string) => ({ _id: id as Id<"lessons">, unitId: unit as Id<"units"> | undefined }) as Doc<"lessons">;

describe("lesson counting", () => {
  it("counts a video and its notes as one lesson", () => {
    const lessons = [part("v1", "u1"), part("n1", "u1"), part("v2", "u2"), part("n2", "u2")];
    expect(unitTally(lessons, new Set(["v1", "n1", "v2"]))).toEqual({ done: 1, total: 2 });
  });
  it("counts a part with no unit as its own lesson", () => {
    expect(unitTally([part("a"), part("b")], new Set(["a"]))).toEqual({ done: 1, total: 2 });
  });
});
