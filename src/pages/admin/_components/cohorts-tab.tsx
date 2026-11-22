import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Label } from "@/components/ui/label.tsx";
import { CalendarDays, Plus, Users } from "lucide-react";
import { addWeeks, format, parseISO } from "date-fns";
import { DEFAULT_DURATION_WEEKS } from "@/convex/lib/pricing.ts";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { useViewer } from "@/hooks/use-viewer.ts";
import { useFields } from "../_lib/use-fields.ts";
import CohortApplications from "./cohort-applications.tsx";
import CohortInterviews from "./cohort-interviews.tsx";

const endDateFor = (start: string, weeks: number) => format(addWeeks(parseISO(start), weeks), "yyyy-MM-dd");

// Changes how long one cohort runs. The end date moves with the weeks, or can be set by hand.
function CohortLength({ cohort, defaultWeeks }: { cohort: Doc<"cohorts">; defaultWeeks: number }) {
  const save = useMutation(api.academics.pricing.setCohortDuration);
  const [weeks, setWeeks] = useState(String(cohort.durationWeeks ?? defaultWeeks));
  const [end, setEnd] = useState(cohort.endDate);
  const changed = end !== cohort.endDate || Number(weeks) !== (cohort.durationWeeks ?? defaultWeeks);
  const saving = useAction(
    () => save({ cohortId: cohort._id, durationWeeks: Number(weeks) === defaultWeeks ? undefined : Number(weeks), endDate: end }),
    "Cohort length saved",
  );
  return (
    <div className="flex flex-wrap items-end gap-3 rounded-xl bg-muted/60 px-4 py-3 text-sm">
      <div className="space-y-1">
        <Label htmlFor={`weeks-${cohort._id}`}>Length (weeks)</Label>
        <Input
          id={`weeks-${cohort._id}`}
          inputMode="numeric"
          className="h-9 w-24 bg-background"
          value={weeks}
          onChange={(e) => {
            setWeeks(e.target.value);
            const n = Number(e.target.value);
            if (Number.isInteger(n) && n > 0) setEnd(endDateFor(cohort.startDate, n));
          }}
        />
      </div>
      <div className="space-y-1">
        <Label htmlFor={`end-${cohort._id}`}>Ends on</Label>
        <Input id={`end-${cohort._id}`} type="date" className="h-9 bg-background" value={end} onChange={(e) => setEnd(e.target.value)} />
      </div>
      {changed && <Button size="sm" disabled={saving.pending} onClick={() => void saving.run()}>Save length</Button>}
    </div>
  );
}

function Roster({ cohortId }: { cohortId: Id<"cohorts"> }) {
  const roster = useQuery(api.academics.enrolment.cohortRoster, { cohortId });
  const setStatus = useMutation(api.academics.enrolment.setEnrolmentStatus);
  if (!roster) return <Skeleton className="h-10 w-full" />;
  if (roster.length === 0) return <p className="text-sm text-muted-foreground">No students yet.</p>;
  return (
    <div className="space-y-2 border-t pt-4">
      <p className="text-sm font-semibold">Students ({roster.length})</p>
      <ul className="divide-y rounded-xl border text-sm">
        {roster.map(({ enrolment, user }) => (
          <li key={enrolment._id} className="flex items-center justify-between gap-2 px-3 py-2">
            <span className="min-w-0 truncate">{user?.name ?? user?.email ?? "Student"}</span>
            <div className="flex shrink-0 items-center gap-2">
              <Badge variant="secondary" className="capitalize">{enrolment.status}</Badge>
              <Button size="sm" variant="ghost" onClick={() => setStatus({ enrolmentId: enrolment._id, status: enrolment.status === "completed" ? "active" : "completed" })}>
                {enrolment.status === "completed" ? "Reopen" : "Mark complete"}
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

export default function CohortsTab() {
  const { isAdmin } = useViewer();
  const cohorts = useQuery(api.academics.enrolment.listCohorts, isAdmin ? {} : "skip");
  const programmes = useQuery(api.academics.catalog.listProgrammes, {});
  const create = useMutation(api.academics.enrolment.createCohort);
  const setOpen = useMutation(api.academics.enrolment.setCohortOpen);
  const setInOrder = useMutation(api.academics.enrolment.setLessonsInOrder);
  const f = useFields({ programmeId: "", name: "", startDate: "", endDate: "", capacity: "50" });
  const weeksFor = (programmeId: string) => programmes?.find((p) => p._id === programmeId)?.pricing?.durationWeeks ?? DEFAULT_DURATION_WEEKS;
  const fillEnd = (start: string, programmeId: string) => {
    if (start) f.set("endDate")({ target: { value: endDateFor(start, weeksFor(programmeId)) } });
  };
  const { run, pending } = useAction(
    () =>
      create({
        programmeId: f.values.programmeId as Id<"programmes">,
        name: f.values.name,
        startDate: f.values.startDate,
        endDate: f.values.endDate,
        capacity: Number(f.values.capacity),
      }),
    "Cohort created",
  );
  if (!isAdmin) return <p className="text-muted-foreground">Admin access required.</p>;
  return (
    <div className="space-y-6">
      <form
        className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm"
        onSubmit={async (e) => {
          e.preventDefault();
          if (!f.values.programmeId) {
            toast.error("Choose a programme first");
            return;
          }
          if (await run()) f.reset();
        }}
      >
        <div>
          <h3 className="text-lg font-semibold">New cohort</h3>
          <p className="text-sm text-muted-foreground">An intake of students who start the programme together.</p>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5">
            <Label>Programme</Label>
            <Select value={f.values.programmeId} onValueChange={(v) => { f.set("programmeId")({ target: { value: v } }); fillEnd(f.values.startDate, v); }}>
              <SelectTrigger className="w-full" aria-label="Programme"><SelectValue placeholder="Choose a programme" /></SelectTrigger>
              <SelectContent>
                {programmes?.map((p) => <SelectItem key={p._id} value={p._id}>{p.title}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cohort-name">Cohort name</Label>
            <Input id="cohort-name" required placeholder="January 2027 Cohort" value={f.values.name} onChange={f.set("name")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cohort-start">Start date</Label>
            <Input
              id="cohort-start"
              required
              type="date"
              value={f.values.startDate}
              onChange={(e) => {
                f.set("startDate")(e);
                // The end date follows the programme's length; admins can still change it.
                fillEnd(e.target.value, f.values.programmeId);
              }}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cohort-end">End date <span className="font-normal text-muted-foreground">({weeksFor(f.values.programmeId)} weeks by default)</span></Label>
            <Input id="cohort-end" required type="date" value={f.values.endDate} onChange={f.set("endDate")} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="cohort-cap">Seats</Label>
            <Input id="cohort-cap" required type="number" min={1} placeholder="50" value={f.values.capacity} onChange={f.set("capacity")} />
          </div>
          <div className="flex items-end">
            <Button type="submit" className="w-full" disabled={pending}><Plus className="size-4" /> Create cohort</Button>
          </div>
        </div>
      </form>
      {cohorts === undefined ? <Skeleton className="h-20 w-full" /> : cohorts.map(({ cohort, programmeTitle, enrolled }) => (
        <div key={cohort._id} className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-lg font-semibold">{cohort.name}</p>
                <Badge variant={cohort.isOpen ? "default" : "secondary"}>{cohort.isOpen ? "Admissions open" : "Closed"}</Badge>
              </div>
              <p className="text-sm text-muted-foreground">{programmeTitle}</p>
              <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground">
                <span className="inline-flex items-center gap-1.5"><CalendarDays className="size-3.5" />{cohort.startDate} to {cohort.endDate}</span>
                <span className="inline-flex items-center gap-1.5"><Users className="size-3.5" />{enrolled} of {cohort.capacity} seats filled</span>
              </p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => setOpen({ cohortId: cohort._id, isOpen: !cohort.isOpen })}>
              {cohort.isOpen ? "Close admissions" : "Open admissions"}
            </Button>
          </div>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-muted/60 px-4 py-3 text-sm">
            <span>
              <span className="font-medium">Lessons must be taken in order</span>
              <span className="block text-xs text-muted-foreground">Students finish each lesson before the next one opens.</span>
            </span>
            <Switch
              checked={cohort.lessonsInOrder ?? false}
              onCheckedChange={(on) => setInOrder({ cohortId: cohort._id, lessonsInOrder: on }).then(() => toast.success(on ? "Lessons now open in order" : "Lessons can be taken in any order"), () => toast.error("Could not change this setting"))}
            />
          </label>
          <CohortLength cohort={cohort} defaultWeeks={weeksFor(cohort.programmeId)} />
          <CohortApplications cohortId={cohort._id} />
          <CohortInterviews cohortId={cohort._id} />
          <Roster cohortId={cohort._id} />
        </div>
      ))}
    </div>
  );
}
