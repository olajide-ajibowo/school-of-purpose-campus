// Stage 4 rules from the curriculum brief: blueprint tracker, outcome tasks, routine tracker, capstone and pacing.
// Shared by the server and the browser so both agree.

export type ItemStatus = "not_started" | "drafted" | "finalised";

export const ITEM_STATUS_LABEL: Record<ItemStatus, string> = {
  not_started: "Not started",
  drafted: "Drafted",
  finalised: "Finalised",
};

// Keys match the existing Blueprint Studio items.
export const TRACKER: { key: string; draftedIn: string; finalisedIn: string; finalNote?: string; draftNote?: string }[] = [
  { key: "purpose", draftedIn: "1.2", finalisedIn: "4.4" },
  { key: "calling", draftedIn: "1.2", finalisedIn: "4.4" },
  { key: "assignments", draftedIn: "1.2", finalisedIn: "4.3" },
  { key: "talent", draftedIn: "2.3", finalisedIn: "4.4" },
  { key: "gift", draftedIn: "2.3", finalisedIn: "4.4" },
  { key: "audience", draftedIn: "4.1", finalisedIn: "4.4" },
  { key: "warning", draftedIn: "2.5", finalisedIn: "4.4" },
  { key: "encounter", draftedIn: "2.1", finalisedIn: "4.4", finalNote: "ongoing, reviewed at 4.4" },
  { key: "timelines", draftedIn: "4.3", finalisedIn: "4.4" },
  { key: "tribe", draftedIn: "1.4", finalisedIn: "2.4", draftNote: "one Bible character" },
  { key: "anatomy", draftedIn: "2.1", finalisedIn: "4.4" },
  { key: "namecode", draftedIn: "2.4", finalisedIn: "4.4" },
  { key: "helper", draftedIn: "4.2", finalisedIn: "4.4" },
];

export const TRACKER_KEYS = TRACKER.map((t) => t.key);

export const itemsDraftedIn = (courseCode: string) => TRACKER.filter((t) => t.draftedIn === courseCode).map((t) => t.key);

export type OutcomeTask =
  | { kind: "blueprint"; items: string[]; title: string }
  | {
      kind: "submission";
      title: string;
      prompt: string;
      allowFile?: boolean;
      // private: hidden from staff unless the student shares it. community: student may post to the Square.
      privacy?: "lecturer_optional" | "community_optional";
      signed?: boolean;
      partner?: boolean;
      blueprintItems?: string[];
      routine?: boolean;
    }
  | { kind: "capstone"; title: string };

export const OUTCOME_TASKS: Record<string, OutcomeTask> = {
  "1.1": { kind: "submission", title: "Short reflection", prompt: "Where does purpose come from, and which symptoms of purpose do you notice in your own life?" },
  "1.2": { kind: "blueprint", title: "First draft of Purpose, Calling and Assignments", items: ["purpose", "calling", "assignments"] },
  "1.3": { kind: "submission", title: "Personal pursuit plan", prompt: "Write your personal pursuit plan: time with God, the Word, prayer and following Christ.", allowFile: true },
  "1.4": {
    kind: "submission",
    title: "Mirror one Bible character",
    prompt: "Choose one Bible character. What did they face, how did they overcome, and what will you adjust in your own life?",
    allowFile: true,
    blueprintItems: ["tribe"],
  },
  "2.1": { kind: "blueprint", title: "Encounters and Prophetic Anatomy", items: ["encounter", "anatomy"] },
  "2.2": {
    kind: "submission",
    title: "Repeated-pain patterns",
    prompt: "Record the pain patterns that keep repeating in your life and what they may be pointing to.",
    allowFile: true,
    privacy: "lecturer_optional",
  },
  "2.3": { kind: "blueprint", title: "Talent and Spiritual Gift", items: ["talent", "gift"] },
  "2.4": { kind: "blueprint", title: "Name Code and Tribe", items: ["namecode", "tribe"] },
  "2.5": { kind: "blueprint", title: "Destiny Warning", items: ["warning"] },
  "3.1": { kind: "submission", title: "Short reflection", prompt: "Name the engineers acting on your own daily life, visible and invisible." },
  "3.2": {
    kind: "submission",
    title: "Daniel 1:8 pre-decision statement",
    prompt: "Write your pre-decision statement: what you have purposed in your heart not to do, and what you will do instead.",
    signed: true,
  },
  "3.3": {
    kind: "submission",
    title: "Routine Audit worksheet",
    prompt: "Complete the Routine Audit (time, domains, invasion points, identity). Type it here or upload the worksheet.",
    allowFile: true,
    routine: true,
  },
  "3.4": { kind: "submission", title: "One idea, its vision and a first plan", prompt: "Write up one idea, its vision, and a first plan to move it forward.", allowFile: true },
  "3.5": {
    kind: "submission",
    title: "Scars-to-stars testimony",
    prompt: "Write your own scars-to-stars testimony.",
    allowFile: true,
    privacy: "community_optional",
  },
  "4.1": { kind: "blueprint", title: "Target Audience", items: ["audience"] },
  "4.2": {
    kind: "submission",
    title: "Destiny helpers and an accountability partner",
    prompt: "Fill Destiny Helper in your tracker, then name one accountability partner and how you will meet.",
    partner: true,
    blueprintItems: ["helper"],
  },
  "4.3": {
    kind: "submission",
    title: "12-month launch plan",
    prompt: "Your 12-month launch plan: assignments, audience, helpers and dates in one plan.",
    allowFile: true,
    blueprintItems: ["timelines", "assignments"],
  },
  "4.4": { kind: "capstone", title: "Final portfolio and Blueprint Defence" },
};

// The rubric for the capstone defence, from course 1.2.5 and 4.4.2.
export const PROOFS = [
  "Lasting",
  "Spiritual",
  "Found in God",
  "A witness in your spirit",
  "A solution to a problem",
] as const;

export const PACE = { lessonsPerWeek: 2, weeks: 37, lessons: 73 } as const;

// Routine tracker: daily for the first 28 days, then one check-in a week through week 12.
export const ROUTINE = { dailyDays: 28, lastWeek: 12, firstWeeklyWeek: 5 } as const;
export const ROUTINE_SLOTS: string[] = [
  ...Array.from({ length: ROUTINE.dailyDays }, (_, i) => `d${i + 1}`),
  ...Array.from({ length: ROUTINE.lastWeek - ROUTINE.firstWeeklyWeek + 1 }, (_, i) => `w${i + ROUTINE.firstWeeklyWeek}`),
];

// Which check-in is due on a given day of the programme (day 1 = start date). Null once week 12 is over.
export function routineSlotForDay(day: number): string | null {
  if (day < 1) return null;
  if (day <= ROUTINE.dailyDays) return `d${day}`;
  const week = Math.ceil(day / 7);
  return week <= ROUTINE.lastWeek ? `w${week}` : null;
}

export const slotOrder = (slot: string) => ROUTINE_SLOTS.indexOf(slot);

export const slotLabel = (slot: string) => (slot.startsWith("d") ? `Day ${slot.slice(1)}` : `Week ${slot.slice(1)}`);

export const DEFAULT_ROUTINE_PROMPT = (slot: string) =>
  slot.startsWith("d")
    ? "Did you keep the guarded morning today: no screen before the Spirit, then time with God before anything else?"
    : "Look back over this week. Which pillar held, which slipped, and what will you adjust next week?";

// Days between two YYYY-MM-DD calendar dates, counting the start as day 1.
export function dayNumber(startDate: string, today: string): number {
  const a = Date.UTC(...ymd(startDate));
  const b = Date.UTC(...ymd(today));
  return Math.round((b - a) / 86_400_000) + 1;
}

function ymd(s: string): [number, number, number] {
  const [y, m, d] = s.split("-").map(Number);
  return [y ?? 1970, (m ?? 1) - 1, d ?? 1];
}

export const isCalendarDate = (s: string) => /^\d{4}-\d{2}-\d{2}$/.test(s);
