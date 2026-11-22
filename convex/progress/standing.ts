import { PASS_MARK } from "../grades/scale.ts";

// Thresholds staff see explained in the Progress tab.
export const MIN_ATTENDANCE = 75;
export const PACE_SLACK = 20;
export const INACTIVE_DAYS = 14;
const DAY_MS = 86_400_000;

export type Standing = "on_track" | "watch" | "behind";

export type StandingInput = {
  lessonsPct: number;
  expectedPct: number;
  attendancePct: number | null;
  examAvg: number | null;
  lastActive: number | null;
  cohortStarted: boolean;
  now: number;
};

// How far through the cohort's dates we are, as a percentage of lessons a student should have done.
export function expectedPace(startDate: string, endDate: string, now: number): number {
  const start = Date.parse(startDate);
  const end = Date.parse(endDate);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return 0;
  const fraction = (now - start) / (end - start);
  return Math.round(Math.min(1, Math.max(0, fraction)) * 100);
}

export function percent(part: number, whole: number): number {
  return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

// One reason per concern; one concern means "watch", two or more means "behind".
export function assessStanding(s: StandingInput): { status: Standing; reasons: string[] } {
  const reasons: string[] = [];
  if (s.attendancePct !== null && s.attendancePct < MIN_ATTENDANCE) {
    reasons.push(`Attendance ${s.attendancePct}% (aim for ${MIN_ATTENDANCE}%+)`);
  }
  if (s.examAvg !== null && s.examAvg < PASS_MARK) {
    reasons.push(`Exam average ${s.examAvg}% (pass mark ${PASS_MARK}%)`);
  }
  if (s.lessonsPct < s.expectedPct - PACE_SLACK) {
    reasons.push(`Lessons ${s.lessonsPct}% done, about ${s.expectedPct}% expected by now`);
  }
  if (s.cohortStarted) {
    if (s.lastActive === null) reasons.push("No activity yet");
    else {
      const days = Math.floor((s.now - s.lastActive) / DAY_MS);
      if (days >= INACTIVE_DAYS) reasons.push(`Inactive for ${days} days`);
    }
  }
  const status: Standing = reasons.length === 0 ? "on_track" : reasons.length === 1 ? "watch" : "behind";
  return { status, reasons };
}
