import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { ChevronRight, Compass, Flame, ListChecks } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Progress } from "@/components/ui/progress.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { localToday } from "@/pages/blueprint/_lib/journey.ts";
import Panel from "./panel.tsx";

function Row({ icon: Icon, title, detail, value, to }: { icon: typeof Flame; title: string; detail: string; value?: number; to: string }) {
  return (
    <Link to={to} className="group flex items-center gap-3 rounded-xl p-2 -mx-2 hover:bg-muted/60">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground">
        <Icon className="size-4" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1 space-y-1">
        <span className="block text-sm font-medium">{title}</span>
        <span className="block truncate text-xs text-muted-foreground">{detail}</span>
        {value !== undefined && <Progress value={value} className="h-1.5" />}
      </span>
      <ChevronRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

// Blueprint Tracker, routine and Blueprint Experience as three short rows.
export default function JourneyCard() {
  const t = useQuery(api.journey.tracker.mineTracker, {});
  const r = useQuery(api.journey.routine.mine, { today: localToday() });
  const e = useQuery(api.blueprintExperience.experience.mine, {});
  if (t === undefined || r === undefined || e === undefined) return <Skeleton className="h-48 w-full rounded-2xl" />;

  const total = t?.items.length ?? 13;
  const drafted = t?.items.filter((i) => i.status !== "not_started").length ?? 0;
  const finalised = t?.items.filter((i) => i.status === "finalised").length ?? 0;
  const routineDetail = !r?.started
    ? "Begins in course 3.3"
    : r.due && !r.due.done
      ? `Check in now: ${r.due.label}`
      : `${r.streak} streak · ${r.doneCount} of ${r.total} check-ins`;

  return (
    <Panel title="My journey" icon={Compass}>
      <div className="space-y-1">
        <Row icon={ListChecks} title="Blueprint Tracker" detail={`${drafted} of ${total} drafted · ${finalised} finalised`} value={Math.round((drafted / total) * 100)} to="/blueprint" />
        <Row icon={Flame} title="Routine tracker" detail={routineDetail} value={r?.started ? Math.round((r.doneCount / r.total) * 100) : undefined} to="/blueprint?tab=routine" />
        <Row icon={Compass} title="Blueprint Experience" detail={e ? `${Object.keys(e.answers).length} answers saved` : "A guided reflection. Not started"} to="/campus/games" />
      </div>
    </Panel>
  );
}
