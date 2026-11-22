import { addDays, format, startOfWeek } from "date-fns";

export type ActivityKind = "lesson" | "assessment" | "devotion";
export type ActivityEvent = { kind: ActivityKind; at: number };

export type StreakSummary = {
  current: number;
  longest: number;
  activeToday: boolean;
  // True when yesterday kept the streak alive but nothing has been done today yet.
  atRisk: boolean;
  weekDays: { key: string; label: string; active: boolean; isToday: boolean; isFuture: boolean }[];
  activeDaysThisWeek: number;
  weekCounts: Record<ActivityKind, number>;
};

export const dayKey = (d: Date): string => format(d, "yyyy-MM-dd");

function countBack(days: Set<string>, from: Date): number {
  let n = 0;
  let d = from;
  while (days.has(dayKey(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

function longestRun(days: Set<string>): number {
  let best = 0;
  for (const key of days) {
    const [y, m, dd] = key.split("-").map(Number);
    const date = new Date(y, m - 1, dd);
    // Only start counting at the first day of a run.
    if (days.has(dayKey(addDays(date, -1)))) continue;
    let len = 0;
    let d = date;
    while (days.has(dayKey(d))) {
      len++;
      d = addDays(d, 1);
    }
    best = Math.max(best, len);
  }
  return best;
}

export function summarize(events: ActivityEvent[], now: Date = new Date()): StreakSummary {
  const days = new Set(events.map((e) => dayKey(new Date(e.at))));
  const todayKey = dayKey(now);
  const activeToday = days.has(todayKey);
  const fromYesterday = countBack(days, addDays(now, -1));
  const current = activeToday ? fromYesterday + 1 : fromYesterday;

  const weekStart = startOfWeek(now, { weekStartsOn: 1 });
  const weekDays = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    const key = dayKey(d);
    return { key, label: format(d, "EEEEE"), active: days.has(key), isToday: key === todayKey, isFuture: key > todayKey };
  });
  const weekStartMs = weekStart.getTime();
  const weekCounts: Record<ActivityKind, number> = { lesson: 0, assessment: 0, devotion: 0 };
  for (const e of events) if (e.at >= weekStartMs && e.at <= now.getTime()) weekCounts[e.kind]++;

  return {
    current,
    longest: Math.max(longestRun(days), current),
    activeToday,
    atRisk: !activeToday && fromYesterday > 0,
    weekDays,
    activeDaysThisWeek: weekDays.filter((d) => d.active).length,
    weekCounts,
  };
}
