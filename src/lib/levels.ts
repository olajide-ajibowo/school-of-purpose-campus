// The four school levels. Existing courses keep their numeric level (100-400);
// this maps them to the named stages without changing stored data.
const LEVEL_NAMES: Record<number, { name: string; tagline: string; blurb: string }> = {
  100: { name: "Awaken", tagline: "Look Up", blurb: "Begin the journey of self-discovery" },
  200: { name: "Discover", tagline: "Look Within", blurb: "Explore your strengths, gifts and experiences" },
  300: { name: "Become", tagline: "Character and Discipline", blurb: "Develop character, capacity and discipline" },
  400: { name: "Deploy", tagline: "Look Around You", blurb: "Turn learning into service and impact" },
};

export const LEVELS = [100, 200, 300, 400] as const;

// The programme at a glance, shown on public pages. Admins can change a cohort's length.
export const PROGRAMME_SUMMARY = "The programme runs for 3 months across four phases, unless a cohort is set differently by the school.";

export function levelName(level: number): string {
  return LEVEL_NAMES[level]?.name ?? `Level ${level}`;
}

export function levelTagline(level: number): string {
  return LEVEL_NAMES[level]?.tagline ?? "";
}

export function levelBlurb(level: number): string {
  return LEVEL_NAMES[level]?.blurb ?? "";
}
