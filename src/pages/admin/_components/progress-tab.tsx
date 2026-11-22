import { useState } from "react";
import { useQuery } from "convex/react";
import { Users } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { STANDING } from "@/pages/progress/_lib/standing.ts";
import type { StandingKey } from "@/pages/progress/_lib/standing.ts";
import { cn } from "@/lib/utils.ts";

type Filter = "attention" | "all";
const CARD = "rounded-2xl border border-foreground/10 bg-card/60 p-5 backdrop-blur-xl";
const pct = (n: number | null) => (n === null ? "-" : `${n}%`);

function lastSeen(iso: string | null): string {
  if (!iso) return "Never";
  const days = Math.floor((Date.now() - Date.parse(iso)) / 86_400_000);
  if (days <= 0) return "Today";
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

function CohortStanding({ cohortId }: { cohortId: Id<"cohorts"> }) {
  const data = useQuery(api.progress.overview.cohortStanding, { cohortId });
  const [filter, setFilter] = useState<Filter>("attention");
  if (data === undefined) return <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16" />)}</div>;

  const counts: Record<StandingKey, number> = { behind: 0, watch: 0, on_track: 0 };
  for (const s of data.students) counts[s.status] += 1;
  const shown = filter === "all" ? data.students : data.students.filter((s) => s.status !== "on_track");

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {(Object.keys(counts) as StandingKey[]).map((k) => {
          const look = STANDING[k];
          return (
            <div key={k} className={cn(CARD, "flex flex-col items-start gap-2 p-3 sm:flex-row sm:items-center sm:gap-3 sm:p-4")}>
              <span className={cn("flex size-10 items-center justify-center rounded-xl", look.badge)}><look.icon className="size-5" aria-hidden="true" /></span>
              <div>
                <p className="font-serif text-2xl font-semibold leading-none">{counts[k]}</p>
                <p className="text-xs text-muted-foreground">{look.label}</p>
              </div>
            </div>
          );
        })}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">Timetable pace: about {data.expectedPct}% of {data.totalLessons} lessons expected by now.</p>
        <ToggleGroup type="single" aria-label="Show students" value={filter} onValueChange={(v) => v && setFilter(v as Filter)} variant="outline" size="sm">
          <ToggleGroupItem value="attention" className="cursor-pointer px-3">Needs attention</ToggleGroupItem>
          <ToggleGroupItem value="all" className="cursor-pointer px-3">Everyone</ToggleGroupItem>
        </ToggleGroup>
      </div>

      {data.students.length === 0 ? (
        <Empty><EmptyHeader><EmptyMedia variant="icon"><Users /></EmptyMedia><EmptyTitle>No active students</EmptyTitle><EmptyDescription>Students appear here once they are enrolled in this cohort.</EmptyDescription></EmptyHeader></Empty>
      ) : shown.length === 0 ? (
        <p className={cn(CARD, "text-sm text-muted-foreground")}>Everyone in {data.cohortName} is on track.</p>
      ) : (
        <ul className="space-y-2">
          {shown.map((s) => {
            const look = STANDING[s.status];
            return (
              <li key={s.userId} className={cn(CARD, "space-y-2 p-4")}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{s.name}</p>
                    {s.email && <p className="truncate text-xs text-muted-foreground">{s.email}</p>}
                  </div>
                  <Badge variant="secondary" className={look.badge}><look.icon className="size-3.5" aria-hidden="true" />{look.label}</Badge>
                </div>
                <dl className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                  {[
                    ["Lessons", pct(s.lessonsPct)],
                    ["Attendance", pct(s.attendancePct)],
                    ["Exam average", pct(s.examAvg)],
                    ["Last active", lastSeen(s.lastActive)],
                  ].map(([k, v]) => (
                    <div key={k} className="rounded-lg bg-muted/60 px-2 py-1.5">
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="font-semibold">{v}</dd>
                    </div>
                  ))}
                </dl>
                {s.reasons.length > 0 && <p className="text-xs text-muted-foreground">{s.reasons.join(" · ")}</p>}
              </li>
            );
          })}
        </ul>
      )}
      {data.truncated && <p className="text-xs text-muted-foreground">Showing the first 150 students in this cohort.</p>}
    </div>
  );
}

export default function ProgressTab() {
  const cohorts = useQuery(api.progress.overview.cohortOptions, {});
  const [picked, setPicked] = useState<Id<"cohorts"> | null>(null);
  if (cohorts === undefined) return <Skeleton className="h-40 w-full" />;
  if (cohorts.length === 0) {
    return <Empty><EmptyHeader><EmptyMedia variant="icon"><Users /></EmptyMedia><EmptyTitle>No cohorts yet</EmptyTitle><EmptyDescription>Create a cohort to follow student progress.</EmptyDescription></EmptyHeader></Empty>;
  }
  const cohortId = picked ?? cohorts[0]!._id;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold">Student progress</h2>
          <p className="text-sm text-muted-foreground">Who is falling behind, and why.</p>
        </div>
        <Select value={cohortId} onValueChange={(v) => setPicked(v as Id<"cohorts">)}>
          <SelectTrigger className="w-full cursor-pointer sm:w-72" aria-label="Cohort"><SelectValue /></SelectTrigger>
          <SelectContent>
            {cohorts.map((c) => <SelectItem key={c._id} value={c._id}>{c.name} · {c.programmeTitle}</SelectItem>)}
          </SelectContent>
        </Select>
      </div>
      <CohortStanding key={cohortId} cohortId={cohortId} />
      <details className="text-xs text-muted-foreground">
        <summary className="cursor-pointer font-medium text-foreground">How standing is worked out</summary>
        <p className="mt-2">Each concern counts once: attendance under 75%, exam average under the 80% pass mark, lessons more than 20 points behind the timetable, or no activity for 14 days. One concern is "Keep an eye"; two or more is "Falling behind".</p>
      </details>
    </div>
  );
}
