import { useEffect, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { CheckCheck, UserCheck, UserPlus, X } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";

type Status = "present" | "late" | "absent" | "excused";
const STATUSES: { value: Status; label: string; on: string }[] = [
  { value: "present", label: "Present", on: "bg-accent text-accent-foreground border-accent" },
  { value: "late", label: "Late", on: "bg-chart-3 text-white border-chart-3" },
  { value: "absent", label: "Absent", on: "bg-destructive text-white border-destructive" },
  { value: "excused", label: "Excused", on: "bg-muted-foreground text-background border-muted-foreground" },
];

const clock = (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Africa/Lagos" });

type Data = NonNullable<ReturnType<typeof useRegister>>;
function useRegister(sessionId: Id<"sessions">) {
  return useQuery(api.live.register.forSession, { sessionId });
}

function ClassReps({ cohortId, rows }: { cohortId: Id<"cohorts">; rows: Data["rows"] }) {
  const setRep = useMutation(api.live.register.setRep);
  const [pick, setPick] = useState("");
  const reps = rows.filter((r) => r.isRep);
  const others = rows.filter((r) => !r.isRep);
  const change = async (userId: Id<"users">, on: boolean) => {
    try {
      await setRep({ cohortId, userId, on });
      toast.success(on ? "Class rep appointed. They can now take the register for this cohort's classes." : "Class rep removed.");
      setPick("");
    } catch {
      toast.error("Could not update the class rep.");
    }
  };
  return (
    <div className="rounded-xl bg-secondary/60 p-4">
      <p className="text-sm font-semibold">Class reps</p>
      <p className="text-xs text-muted-foreground">A class rep can take the register for every class in this cohort. They can't rate participation.</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        {reps.map((r) => (
          <span key={r.userId} className="inline-flex items-center gap-1 rounded-full bg-card px-3 py-1 text-sm">
            {r.name}
            <button type="button" className="cursor-pointer rounded-full p-0.5 hover:bg-muted" onClick={() => void change(r.userId, false)} aria-label={`Remove ${r.name} as class rep`}><X className="size-3.5" /></button>
          </span>
        ))}
        {others.length > 0 && (
          <span className="inline-flex items-center gap-1">
            <select className="cursor-pointer rounded-md border bg-background px-2 py-1 text-sm" value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Choose a student to appoint as class rep">
              <option value="">Choose a student…</option>
              {others.map((r) => <option key={r.userId} value={r.userId}>{r.name}</option>)}
            </select>
            <Button size="sm" variant="outline" disabled={!pick} onClick={() => void change(pick as Id<"users">, true)}><UserPlus className="size-3.5" /> Appoint</Button>
          </span>
        )}
      </div>
    </div>
  );
}

// The class register. Students who tap Join appear automatically with their join time;
// the lecturer or the class rep checks the list against who is really in the meeting.
export default function Register({ sessionId }: { sessionId: Id<"sessions"> }) {
  const data = useRegister(sessionId);
  const mark = useMutation(api.live.register.mark);
  const confirm = useMutation(api.live.register.confirmJoins);
  const [othersAbsent, setOthersAbsent] = useState(true);
  const ready = data !== undefined && data !== null;
  // Opened from "take the register": scroll to it once it has loaded.
  useEffect(() => {
    if (ready && window.location.hash === "#register") document.getElementById("register")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [ready]);
  if (data === undefined) return <Skeleton className="h-40 w-full rounded-2xl" />;
  if (data === null) return null;

  const isStaff = data.role === "staff";
  const now = Date.now();
  const start = Date.parse(data.startsAt);
  const ended = now > start + data.durationMin * 60_000;
  const live = now >= start - 15 * 60_000 && !ended;
  const joined = data.rows.filter((r) => r.joinedAt).length;
  const unconfirmed = data.rows.filter((r) => r.joinedAt && !r.status).length;
  const marked = data.rows.filter((r) => r.status).length;

  const save = async (userId: Id<"users">, status: Status, participation?: number) => {
    try {
      await mark({ sessionId, userId, status, participation });
    } catch (e) {
      toast.error(e instanceof Error && e.message.includes("Participation") ? "Participation must be 0 to 100." : "Could not save that mark.");
    }
  };
  const confirmAll = async () => {
    try {
      const r = await confirm({ sessionId, markOthersAbsent: ended && othersAbsent });
      toast.success(`Confirmed ${r.confirmed} who joined${r.absent ? ` and marked ${r.absent} absent` : ""}.`);
    } catch {
      toast.error("Could not confirm the register.");
    }
  };

  return (
    <section id="register" className="space-y-4 rounded-2xl border bg-card p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 font-serif text-2xl font-semibold">
            Class register
            {live && <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2 py-0.5 font-sans text-xs font-semibold text-white"><span className="size-1.5 animate-pulse rounded-full bg-white" /> Updating live</span>}
          </p>
          <p className="max-w-prose text-sm text-muted-foreground">
            Students who tap Join appear here on their own, with the time they joined. Joining within 15 minutes of the start counts as present, later as late.
            Check the list against who is really in the meeting and change anyone who isn't.{!isStaff && " You're taking this register as class rep."}
          </p>
        </div>
        <dl className="flex gap-4 text-center text-sm">
          <div><dt className="text-muted-foreground">Joined</dt><dd className="font-serif text-2xl font-semibold">{joined}<span className="text-base text-muted-foreground">/{data.rows.length}</span></dd></div>
          <div><dt className="text-muted-foreground">Marked</dt><dd className="font-serif text-2xl font-semibold">{marked}</dd></div>
        </dl>
      </div>

      {data.rows.length > 0 && (unconfirmed > 0 || ended) && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-accent/40 bg-accent/10 p-3">
          <Button size="sm" onClick={() => void confirmAll()} disabled={unconfirmed === 0 && !(ended && othersAbsent)}>
            <CheckCheck className="size-4" /> Confirm everyone who joined
          </Button>
          {ended ? (
            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <Checkbox checked={othersAbsent} onCheckedChange={(v) => setOthersAbsent(v === true)} /> and mark the rest absent
            </label>
          ) : (
            <span className="text-xs text-muted-foreground">Once the class ends you can also mark everyone who didn't join as absent.</span>
          )}
        </div>
      )}

      {data.rows.length === 0 ? (
        <p className="text-sm text-muted-foreground">No active students in this cohort yet.</p>
      ) : (
        <ul className="divide-y">
          {data.rows.map((r) => {
            const shown = r.status ?? r.suggested;
            return (
              <li key={r.userId} className="flex flex-wrap items-center gap-x-3 gap-y-2 py-3">
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {r.name}
                    {r.isRep && <span className="ml-2 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">Class rep</span>}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {r.joinedAt ? <span className="inline-flex items-center gap-1 text-foreground"><UserCheck className="size-3.5 text-accent" /> Joined at {clock(r.joinedAt)}</span> : "Didn't tap Join"}
                    {r.status ? ` · marked${r.markedByName ? ` by ${r.markedByName}` : ""}` : r.suggested ? " · not confirmed yet" : ""}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1" role="group" aria-label={`Attendance for ${r.name}`}>
                  {STATUSES.map((s) => (
                    <button
                      key={s.value}
                      type="button"
                      onClick={() => void save(r.userId, s.value)}
                      aria-pressed={r.status === s.value}
                      className={cn(
                        "cursor-pointer rounded-full border px-2.5 py-1 text-xs font-medium transition-colors",
                        r.status === s.value ? s.on : shown === s.value ? "border-dashed border-foreground/40 text-foreground" : "text-muted-foreground hover:bg-muted",
                      )}
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
                {isStaff && (
                  <Input
                    key={`${r.userId}-${r.participation}`}
                    type="number" min={0} max={100}
                    className="h-8 w-28"
                    placeholder="Participation %"
                    defaultValue={r.participation ?? ""}
                    onBlur={(e) => {
                      if (e.target.value === "") return;
                      void save(r.userId, (r.status ?? r.suggested ?? "present") as Status, Number(e.target.value));
                    }}
                    aria-label={`Participation for ${r.name}`}
                  />
                )}
              </li>
            );
          })}
        </ul>
      )}
      <p className="text-xs text-muted-foreground">A dashed outline shows what the join time suggests. Marks feed each student's attendance and GPA.</p>

      {isStaff && <ClassReps cohortId={data.cohortId} rows={data.rows} />}
    </section>
  );
}
