import { describe, expect, it } from "vitest";
import { compareCodes, parseBooks, parseCurriculum, parseScriptures } from "./curriculum.ts";

describe("parseCurriculum", () => {
  const phases = parseCurriculum();
  const courses = phases.flatMap((p) => p.courses);
  const units = courses.flatMap((c) => c.units);

  it("matches the school's outline: 4 phases, 18 courses, 73 lessons", () => {
    expect(phases.map((p) => p.name)).toEqual(["Awaken", "Discover", "Become", "Deploy"]);
    expect(phases.map((p) => p.courses.flatMap((c) => c.units).length)).toEqual([17, 20, 23, 13]);
    expect(courses).toHaveLength(18);
    expect(units).toHaveLength(73);
    expect(new Set(units.map((u) => u.code)).size).toBe(73);
  });

  it("gives every course an outcome and every lesson its three detail fields", () => {
    expect(courses.every((c) => c.outcome.length > 0)).toBe(true);
    expect(units.every((u) => u.learn && u.books.length > 0 && u.scriptures.length > 0)).toBe(true);
  });

  it("marks exactly the four worksheet lessons", () => {
    expect(units.filter((u) => u.worksheet).map((u) => u.code)).toEqual(["2.3.5", "2.5.4", "3.3.1", "4.3.3"]);
    expect(units.find((u) => u.code === "2.3.5")?.title).toBe("Documenting Your Gifts");
  });
});

describe("detail parsing", () => {
  it("splits book references and keeps unknown sources as plain text", () => {
    expect(parseBooks("EIBP Preface, ch 1; PB ch 14; Clean Sheet")).toEqual([
      { book: "EIBP", ref: "Preface, ch 1" },
      { book: "PB", ref: "ch 14" },
      { ref: "Clean Sheet" },
    ]);
  });

  it("flags unapproved verses without keeping the asterisk in the reference", () => {
    expect(parseScriptures("Gen 50:20*; John 16:33")).toEqual([
      { ref: "Gen 50:20", pending: true },
      { ref: "John 16:33", pending: false },
    ]);
  });

  it("sorts codes numerically", () => {
    expect(["1.1.10", "1.1.2", "1.2.1"].sort(compareCodes)).toEqual(["1.1.2", "1.1.10", "1.2.1"]);
  });
});
