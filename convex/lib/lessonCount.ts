import type { Doc, Id } from "../_generated/dataModel";

// Students see a lesson as one unit (its video, notes and worksheet together). A unit is done
// when every part of it is done. Parts without a unit count as a lesson on their own.
export function unitTally(lessons: Doc<"lessons">[], done: Set<Id<"lessons">> | Set<string>): { done: number; total: number } {
  const byUnit = new Map<string, boolean>();
  for (const l of lessons) {
    const key = l.unitId ?? l._id;
    byUnit.set(key, (byUnit.get(key) ?? true) && (done as Set<string>).has(l._id));
  }
  return { total: byUnit.size, done: [...byUnit.values()].filter(Boolean).length };
}
