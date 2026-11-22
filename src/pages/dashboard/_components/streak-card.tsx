import { useMemo } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { CalendarCheck, Sprout } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { cn } from "@/lib/utils.ts";
import { summarize } from "../_lib/streaks.ts";
import Panel from "./panel.tsx";

// This week at a glance: streak, the seven days, and the weekly goal.
export default function StreakCard() {
  const data = useQuery(api.progress.streaks.myActivity, {});
  const setGoal = useMutation(api.progress.streaks.setWeeklyGoal);
  const summary = useMemo(() => (data ? summarize(data.events) : null), [data]);

  if (data === undefined) return <Skeleton className="h-48 w-full rounded-2xl" />;
  if (data === null || summary === null) return null;

  const goal = data.weeklyGoal;
  const done = summary.activeDaysThisWeek;
  const changeGoal = async (value: string) => {
    try {
      await setGoal({ goal: Number(value) });
      toast.success("Weekly goal updated");
    } catch (error) {
      toast.error(error instanceof ConvexError ? (error.data as { message: string }).message : "Could not update goal");
    }
  };
  const message =
    done >= goal
      ? "Weekly goal reached. Well done."
      : summary.atRisk
        ? `Keep your ${summary.current}-day streak going with one lesson today.`
        : summary.activeToday
          ? "Today counts. Keep the rhythm going."
          : "A lesson, assessment or devotion counts for today.";

  return (
    <Panel
      title="This week"
      icon={CalendarCheck}
      headerExtra={
        <Select value={String(goal)} onValueChange={changeGoal}>
          <SelectTrigger className="h-7 w-auto cursor-pointer gap-1 text-xs" aria-label="Weekly goal">
            <span className="text-muted-foreground">Goal</span> <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 7 }, (_, i) => i + 1).map((n) => (
              <SelectItem key={n} value={String(n)} className="cursor-pointer">{n} {n === 1 ? "day" : "days"}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      }
    >
      <div className="flex items-end justify-between gap-4">
        <div className="flex items-center gap-2">
          <Sprout className="size-7 text-chart-2" aria-hidden="true" />
          <div>
            <p className="font-serif text-3xl font-semibold leading-none">{summary.current}</p>
            <p className="text-xs text-muted-foreground">day streak</p>
          </div>
        </div>
        <p className="text-right text-sm"><span className="font-semibold">{done}</span><span className="text-muted-foreground"> of {goal} days</span></p>
      </div>
      <ol className="mt-4 grid grid-cols-7 gap-1.5" aria-label="This week">
        {summary.weekDays.map((d) => (
          <li key={d.key} className="flex flex-col items-center gap-1">
            <span
              className={cn(
                "flex size-8 items-center justify-center rounded-full text-[11px] font-semibold",
                d.active ? "bg-accent text-accent-foreground" : "bg-muted text-muted-foreground",
                d.isFuture && "opacity-50",
                d.isToday && "ring-2 ring-primary ring-offset-2 ring-offset-card",
              )}
              aria-label={`${d.key}: ${d.active ? "active" : "no activity"}`}
            >
              {d.label}
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-4 text-sm text-muted-foreground">
        {message}{" "}
        {!summary.activeToday && <Link to="/learn" className="font-medium text-primary hover:underline">Open a lesson</Link>}
      </p>
    </Panel>
  );
}
