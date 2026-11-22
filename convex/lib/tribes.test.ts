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

import { defaultChallenge, weekStartOf } from "./tribes.ts";

describe("tribe weeks", () => {
  it("starts the week on Monday, Lagos time", () => {
    expect(weekStartOf(Date.parse("2026-11-23T08:00:00Z"))).toBe("2026-11-23"); // Monday
    expect(weekStartOf(Date.parse("2026-11-29T22:30:00Z"))).toBe("2026-11-23"); // Sunday 23:30 Lagos
    expect(weekStartOf(Date.parse("2026-11-29T23:30:00Z"))).toBe("2026-11-30"); // Monday 00:30 Lagos
  });
  it("rotates a challenge for each area every week", () => {
    const a = defaultChallenge("Education", "2026-11-23");
    const b = defaultChallenge("Education", "2026-11-30");
    expect(a.title).not.toBe(b.title);
    expect(defaultChallenge("Something new", "2026-11-23").title).toBeTruthy();
  });
});
