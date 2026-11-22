import { describe, expect, it } from "vitest";
import { DEFAULT_TRIBES, matchTribe } from "./tribes.ts";

const tribe = (name: string) => DEFAULT_TRIBES.find((t) => t.name === name)!;

describe("tribe matching from the blueprint", () => {
  it("finds a teacher among educators", () => {
    const m = matchTribe({ purpose: "To teach young people their identity", calling: "Teacher and mentor" }, tribe("Teachers and Educators").keywords);
    expect(m.score).toBeGreaterThan(1);
  });
  it("ignores items outside purpose, calling and assignment", () => {
    expect(matchTribe({ warning: "business pride" }, tribe("Kingdom Entrepreneurs").keywords).score).toBe(0);
  });
  it("gives no match for an empty blueprint", () => {
    expect(matchTribe({}, tribe("Healers and Carers").keywords).score).toBe(0);
  });
});
