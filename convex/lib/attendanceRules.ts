// How a class register reads automatic join records.
//
// A student who taps Join leaves a row with a join time and no status. Until a lecturer or class rep
// confirms it, the join time decides: within 15 minutes of the start counts as present, later as late.
// Taps before the Join window opens or after the class has ended are not recorded at all.

export type AttendanceStatus = "present" | "late" | "absent" | "excused";

export const LATE_AFTER_MIN = 15;
export const JOIN_OPENS_MIN = 15;

type Row = { status?: AttendanceStatus; joinedAt: string } | null | undefined;
type Session = { startsAt: string; durationMin: number };

export function autoStatus(joinedAt: string, startsAt: string): "present" | "late" {
  const lateBy = Date.parse(joinedAt) - Date.parse(startsAt);
  return lateBy > LATE_AFTER_MIN * 60_000 ? "late" : "present";
}

/** The status that counts for grades: the marked one, else read from the join time, else absent. */
export function effectiveStatus(row: Row, session: Session): AttendanceStatus {
  if (!row) return "absent";
  return row.status ?? autoStatus(row.joinedAt, session.startsAt);
}

/** Whether a tap on Join at `now` should be written to the register. */
export function joinCounts(session: Session, now: number): boolean {
  const start = Date.parse(session.startsAt);
  const end = start + session.durationMin * 60_000;
  return now >= start - JOIN_OPENS_MIN * 60_000 && now <= end;
}
