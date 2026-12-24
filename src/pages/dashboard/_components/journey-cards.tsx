import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { localToday } from "@/pages/blueprint/_lib/journey.ts";

function Block({ value, label, to }: { value: string; label: string; to: string }) {
  return (
    <Link to={to} className="min-w-0 rounded-2xl bg-secondary/70 p-3 hover:bg-secondary sm:rounded-[1.25rem] sm:p-4">
      <span className="bento-display block truncate text-[1.375rem] font-extrabold sm:text-[1.875rem]">{value}</span>
      <span className="block truncate text-xs text-muted-foreground sm:text-sm">{label}</span>
    </Link>
  );
}

// Blueprint Tracker, routine and Blueprint Experience as three short rows.
export default function JourneyCard() {
  const t = useQuery(api.journey.tracker.mineTracker, {});
  const r = useQuery(api.journey.routine.mine, { today: localToday() });
  const e = useQuery(api.blueprintExperience.experience.mine, {});
  if (t === undefined || r === undefined || e === undefined) return <Skeleton className="col-span-2 h-44 w-full rounded-[2rem]" />;

  const total = t?.items.length ?? 13;
  const drafted = t?.items.filter((i) => i.status !== "not_started").length ?? 0;
  const finalised = t?.items.filter((i) => i.status === "finalised").length ?? 0;
  const routineDetail = !r?.started
    ? "Begins in course 3.3"
    : r.due && !r.due.done
      ? `Check in now: ${r.due.label}`
      : `${r.streak} streak · ${r.doneCount} of ${r.total} check-ins`;

  return (
    <section className="relative col-span-2 flex flex-col rounded-[1.625rem] bg-card p-5 ring-1 ring-inset ring-border sm:rounded-[2rem] sm:p-7">
      <h2 className="font-sans text-sm font-semibold text-muted-foreground">My journey</h2>
      <div className="mt-3 grid grid-cols-3 gap-2 sm:mt-4 sm:gap-3.5">
        <Block value={`${drafted}/${total}`} label={finalised ? `Blueprint, ${finalised} finalised` : "Blueprint drafted"} to="/blueprint" />
        <Block value={r?.started ? (r.due && !r.due.done ? r.due.label : `${r.streak}`) : "Soon"} label={r?.started ? (r.due && !r.due.done ? "Routine: check in" : "Routine streak") : routineDetail} to="/blueprint?tab=routine" />
        <Block value={e ? `${Object.keys(e.answers).length}` : "Start"} label={e ? "Experience answers" : "Blueprint Experience"} to="/campus/games" />
      </div>
    </section>
  );
}
