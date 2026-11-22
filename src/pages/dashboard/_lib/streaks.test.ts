import { describe, expect, it } from "vitest";
import { summarize, type ActivityEvent } from "./streaks.ts";

// Local-time noon avoids any time zone edge in the test machine.
const at = (y: number, m: number, d: number, h = 12): number => new Date(y, m - 1, d, h).getTime();
const lesson = (ms: number): ActivityEvent => ({ kind: "lesson", at: ms });

// Wednesday 21 October 2026
const NOW = new Date(2026, 9, 21, 15);

describe("summarize", () => {
  it("returns zero for no activity", () => {
    const s = summarize([], NOW);
    expect(s.current).toBe(0);
    expect(s.atRisk).toBe(false);
    expect(s.activeDaysThisWeek).toBe(0);
  });

  it("counts consecutive days including today", () => {
    const s = summarize([lesson(at(2026, 10, 19)), lesson(at(2026, 10, 20)), lesson(at(2026, 10, 21))], NOW);
    expect(s.current).toBe(3);
    expect(s.activeToday).toBe(true);
    expect(s.atRisk).toBe(false);
  });

  it("keeps the streak alive but flags risk when today is empty", () => {
    const s = summarize([lesson(at(2026, 10, 19)), lesson(at(2026, 10, 20))], NOW);
    expect(s.current).toBe(2);
    expect(s.atRisk).toBe(true);
  });

  it("resets after a missed day and remembers the longest run", () => {
    const events = [17, 18, 19].map((d) => lesson(at(2026, 10, d))).concat(lesson(at(2026, 10, 21)));
    const s = summarize(events, NOW);
    expect(s.current).toBe(1);
    expect(s.longest).toBe(3);
  });

  it("counts several actions on one day as one active day", () => {
    const s = summarize([lesson(at(2026, 10, 21, 9)), lesson(at(2026, 10, 21, 13)), { kind: "devotion", at: at(2026, 10, 21, 7) }], NOW);
    expect(s.current).toBe(1);
    expect(s.weekCounts).toEqual({ lesson: 2, assessment: 0, devotion: 1 });
  });

  it("builds a Monday-first week and ignores last week in weekly counts", () => {
    const s = summarize([lesson(at(2026, 10, 18)), lesson(at(2026, 10, 19))], NOW);
    expect(s.weekDays[0].key).toBe("2026-10-19");
    expect(s.weekDays[6].isFuture).toBe(true);
    expect(s.activeDaysThisWeek).toBe(1);
    expect(s.weekCounts.lesson).toBe(1);
  });
});
