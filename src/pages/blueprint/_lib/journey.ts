import { format } from "date-fns";

// The student's local calendar date, used for routine check-ins.
export const localToday = () => format(new Date(), "yyyy-MM-dd");

export const CAPSTONE_STATUS: Record<string, string> = {
  draft: "Not submitted",
  submitted: "With your lecturer",
  changes_requested: "Changes requested",
  reviewed: "Reviewed, defence next",
  defence_scheduled: "Defence scheduled",
  commissioned: "Commissioned",
};
