const MINUTE = 60 * 1000;
// Students may come in a little early and stay a while after the planned end.
export const EARLY_MINUTES = 15;
export const LATE_MINUTES = 60;

export type ClassWindow = "early" | "open" | "ended";

export function classWindow(startsAt: string, durationMin: number, now: number): ClassWindow {
  const start = Date.parse(startsAt);
  if (now < start - EARLY_MINUTES * MINUTE) return "early";
  if (now > start + (durationMin + LATE_MINUTES) * MINUTE) return "ended";
  return "open";
}

export const roomNameFor = (sessionId: string) => `class-${sessionId}`;
