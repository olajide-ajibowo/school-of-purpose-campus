import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { PROGRAMME_SUMMARY } from "@/lib/levels.ts";

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

// The programme facts for public pages, counted from the database so every page agrees.
// Falls back to the general sentence while loading or when nothing is published.
export function useProgrammeSummary(): string {
  const offerings = useQuery(api.academics.pricing.publicOfferings, {});
  const main = offerings?.[0];
  if (!main) return PROGRAMME_SUMMARY;
  const { courses, lessons, weeks } = main.counts;
  const parts = [courses > 0 && plural(courses, "course"), lessons > 0 && plural(lessons, "lesson")].filter(Boolean).join(" and ");
  return `The programme runs for ${plural(weeks, "week")} across four phases${parts ? `, with ${parts}` : ""}, unless a cohort is set differently by the school.`;
}
