import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { format } from "date-fns";
import { CalendarCheck, Flame } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";
import { localToday } from "../_lib/journey.ts";

// The student's local calendar date, so day numbers match their own clock.
const DOT: Record<string, string> = {
  kept: "bg-chart-2 text-white",
  missed: "bg-destructive/20 text-destructive",
  skipped: "bg-muted text-muted-foreground line-through",
  due: "border-2 border-primary text-primary",
  upcoming: "bg-muted/50 text-muted-foreground",
};

function StartRoutine() {
  const start = useMutation(api.journey.routine.start);
  const [date, setDate] = useState(localToday());
  const { run, pending } = useAction(() => start({ startDate: date }), "Routine started");
  return (
    <div className="space-y-3 rounded-2xl border bg-card p-5">
      <h2 className="text-xl font-semibold">Start your 12-week rebuild</h2>
      <p className="text-sm text-muted-foreground">
        From course 3.3: a daily check-in for the first 28 days (the guarded morning), then a weekly check-in through week 12. It keeps running while you take 3.4 and 3.5.
      </p>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Start date" className="sm:w-48" />
        <Button onClick={() => void run()} disabled={pending || !date}>Start routine</Button>
      </div>
    </div>
  );
}

function CheckIn({ prompt, label }: { prompt: string; label: string }) {
  const checkIn = useMutation(api.journey.routine.checkIn);
  const [note, setNote] = useState("");
  const { run, pending } = useAction((kept: boolean) => checkIn({ today: localToday(), kept, note }), "Check-in saved");
  return (
    <div className="space-y-3 rounded-2xl border-2 border-primary/30 bg-card p-5">
      <p className="text-xs font-semibold uppercase tracking-widest text-primary">{label} check-in</p>
      <p className="font-medium">{prompt}</p>
      <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="A line about how it went (optional)" />
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={() => void run(true)} disabled={pending}>Yes, I kept it</Button>
        <Button variant="secondary" onClick={() => void run(false)} disabled={pending}>Not today</Button>
      </div>
    </div>
  );
}

export default function RoutineView() {
  const r = useQuery(api.journey.routine.mine, { today: localToday() });
  if (r === undefined) return <Skeleton className="h-60 w-full" />;
  if (r === null) return null;
  if (!r.started) return <StartRoutine />;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-sidebar p-4 text-sidebar-foreground">
          <Flame className="size-5 text-accent" />
          <p className="font-serif text-3xl font-semibold">{r.streak}</p>
          <p className="text-xs opacity-80">check-in streak</p>
        </div>
        <div className="rounded-2xl border bg-card p-4">
          <CalendarCheck className="size-5 text-primary" />
          <p className="font-serif text-3xl font-semibold">{r.doneCount}<span className="text-base text-muted-foreground">/{r.total}</span></p>
          <p className="text-xs text-muted-foreground">check-ins done</p>
        </div>
      </div>
      <Progress value={(r.doneCount / r.total) * 100} />
      {r.day < 1 && <p className="rounded-xl bg-muted p-4 text-sm">Your routine starts on {format(new Date(`${r.startDate}T00:00:00`), "d MMMM")}.</p>}
      {r.finished && <p className="rounded-xl bg-secondary p-4 text-sm text-secondary-foreground">Week 12 is complete. Well done on finishing the rebuild.</p>}
      {r.due && !r.due.done && <CheckIn key={r.due.slot} prompt={r.due.prompt} label={r.due.label} />}
      {r.due?.done && <p className="rounded-xl bg-secondary p-4 text-sm text-secondary-foreground">{r.due.label} is checked in. See you at the next one.</p>}
      <div className="space-y-2 rounded-2xl border bg-card p-4">
        <p className="text-sm font-semibold">Days 1 to 28</p>
        <div className="grid grid-cols-7 gap-1.5">
          {r.slots.slice(0, 28).map((s) => (
            <span key={s.slot} title={`${s.label}: ${s.state}`} className={cn("flex aspect-square items-center justify-center rounded-lg text-xs font-semibold", DOT[s.state])}>
              {s.slot.slice(1)}
            </span>
          ))}
        </div>
        <p className="pt-2 text-sm font-semibold">Weeks 5 to 12</p>
        <div className="grid grid-cols-8 gap-1.5">
          {r.slots.slice(28).map((s) => (
            <span key={s.slot} title={`${s.label}: ${s.state}`} className={cn("flex aspect-square items-center justify-center rounded-lg text-xs font-semibold", DOT[s.state])}>
              W{s.slot.slice(1)}
            </span>
          ))}
        </div>
      </div>
      {r.recent.length > 0 && (
        <ul className="space-y-2">
          {r.recent.map((c) => (
            <li key={c.slot} className="rounded-xl border bg-card p-3 text-sm">
              <span className="font-semibold">{c.label}</span> · {c.kept ? "Kept" : "Missed"}
              {c.note && <p className="text-muted-foreground">{c.note}</p>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
