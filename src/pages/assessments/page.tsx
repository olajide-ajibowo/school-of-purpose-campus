import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ClipboardCheck, Lock, PlayCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { cn } from "@/lib/utils.ts";
import { FinalCard, TaskRow } from "./_components/exam-card.tsx";
import RepeatClasses from "@/components/repeat-classes.tsx";
import { LEVELS, examState, levelOf, type ExamRow } from "./_lib/exam-status.ts";

const byTitle = (a: ExamRow, b: ExamRow) => a.title.localeCompare(b.title, undefined, { numeric: true });

function Ring({ pct }: { pct: number }) {
  const r = 34;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-24 shrink-0">
      <svg viewBox="0 0 80 80" className="size-full -rotate-90" aria-hidden>
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" className="stroke-white/15" />
        <circle cx="40" cy="40" r={r} fill="none" strokeWidth="7" strokeLinecap="round" className="stroke-accent transition-[stroke-dashoffset] duration-700" strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} />
      </svg>
      <span className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-xl font-semibold">{pct}%</span>
        <span className="text-[10px] opacity-75">passed</span>
      </span>
    </div>
  );
}

export default function AssessmentsPage() {
  const exams = useQuery(api.exams.attempts.available, {});
  const start = useMutation(api.exams.attempts.start);
  const navigate = useNavigate();
  const [level, setLevel] = useState<number>(0);
  const [ready, setReady] = useState<ExamRow | null>(null);
  const [starting, setStarting] = useState(false);

  const begin = async () => {
    if (!ready) return;
    setStarting(true);
    try {
      navigate(`/assessments/${await start({ examId: ready._id })}`);
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not start");
      setStarting(false);
    }
  };

  const all = exams ?? [];
  const openNow = all.filter((e) => e.unlocked && examState(e) !== "passed").length;
  const passed = all.filter((e) => examState(e) === "passed").length;
  const pct = all.length ? Math.round((passed / all.length) * 100) : 0;
  const phases = LEVELS.filter((l) => (level === 0 || l.n === level) && all.some((e) => levelOf(e) === l.n));
  const open = (id: string) => navigate(`/assessments/${id}`);
  const attemptsLeft = ready ? Math.max(ready.maxAttempts - ready.attempts.length, 0) : 0;

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <section className="brand-surface relative isolate overflow-hidden rounded-[2rem] bg-[linear-gradient(160deg,var(--sidebar),var(--primary)_60%,oklch(0.32_0.14_330))] px-6 py-8 text-sidebar-foreground shadow-xl sm:px-10">
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-[radial-gradient(ellipse_at_bottom,rgb(255_255_255/0.08),transparent_70%)]" />
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-md space-y-2">
            <h1 className="font-serif text-4xl font-semibold tracking-tight">Assessments</h1>
            <p className="text-sm leading-relaxed opacity-85">Class work and assignments for every course, and a final exam to close each phase. Each one opens when your lecturer switches it on.</p>
          </div>
          <div className="flex items-center gap-5">
            <Ring pct={pct} />
            <dl className="space-y-1.5 text-sm">
              <div className="flex items-baseline gap-2"><dt className="sr-only">Open now</dt><dd className="text-2xl font-semibold text-accent">{openNow}</dd><span className="opacity-80">open now</span></div>
              <div className="flex items-baseline gap-2"><dt className="sr-only">Passed</dt><dd className="text-lg font-semibold">{passed}</dd><span className="opacity-80">of {all.length} passed</span></div>
            </dl>
          </div>
        </div>
      </section>

      <RepeatClasses />

      <nav className="flex gap-1 overflow-x-auto rounded-2xl border bg-card p-1" aria-label="Phase">
        {[{ n: 0, name: "All" }, ...LEVELS].map((l) => (
          <button
            key={l.n} type="button" aria-pressed={level === l.n} onClick={() => setLevel(l.n)}
            className={cn("flex-1 cursor-pointer whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-colors", level === l.n ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:bg-muted hover:text-foreground")}
          >
            {l.n ? <><span className="opacity-70">Phase {l.n} · </span>{l.name}</> : "All phases"}
          </button>
        ))}
      </nav>

      {exams === undefined ? (
        <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-44 rounded-3xl" />)}</div>
      ) : phases.length === 0 ? (
        <Empty className="rounded-3xl border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon"><ClipboardCheck /></EmptyMedia>
            <EmptyTitle>Nothing here yet</EmptyTitle>
            <EmptyDescription>Class work, assignments and exams for your courses will be listed here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        phases.map((p) => {
          const inPhase = all.filter((e) => levelOf(e) === p.n);
          const finals = inPhase.filter((e) => e.kind === "final").sort(byTitle);
          const tasks = inPhase.filter((e) => e.kind !== "final");
          const courses = [...new Map(tasks.sort(byTitle).map((e) => [e.courseId, e])).values()];
          const done = inPhase.filter((e) => examState(e) === "passed").length;
          return (
            <section key={p.n} className="space-y-4">
              <div className="flex items-end justify-between gap-3 border-b pb-3">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-widest text-primary">Phase {p.n}</p>
                  <h2 className="font-serif text-3xl font-semibold">{p.name}</h2>
                </div>
                <p className="text-sm text-muted-foreground">{done} of {inPhase.length} passed</p>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                {courses.map((first) => {
                  const items = tasks.filter((e) => e.courseId === first.courseId).sort((a, b) => (a.kind === "classwork" ? -1 : 1) - (b.kind === "classwork" ? -1 : 1));
                  const code = first.title.split(" ")[0];
                  const allClosed = items.every((e) => !e.unlocked && e.attempts.length === 0);
                  return (
                    <article key={first.courseId} className="rounded-3xl border bg-card px-5 pt-5 pb-2 shadow-sm">
                      <div className="flex items-start gap-3">
                        <span className="rounded-lg bg-primary px-2 py-1 font-mono text-sm font-semibold text-primary-foreground">{code}</span>
                        <div className="min-w-0 flex-1">
                          <h3 className="font-semibold leading-snug">{first.courseTitle}</h3>
                          {allClosed && <p className="mt-0.5 flex items-center gap-1 text-xs text-muted-foreground"><Lock className="size-3" /> Opens when your lecturer switches it on</p>}
                        </div>
                      </div>
                      <div className="mt-2 divide-y">
                        {items.map((e) => <TaskRow key={e._id} exam={e} onStart={() => setReady(e)} onOpen={open} />)}
                      </div>
                    </article>
                  );
                })}
              </div>
              {finals.map((e) => <FinalCard key={e._id} exam={e} phaseName={`Phase ${p.n}`} onStart={() => setReady(e)} onOpen={open} />)}
            </section>
          );
        })
      )}

      <Dialog open={ready !== null} onOpenChange={(o) => !o && !starting && setReady(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">{ready?.title}</DialogTitle>
            <DialogDescription>{ready?.kind === "final" ? "Covers every course in this phase." : ready?.courseTitle}</DialogDescription>
          </DialogHeader>
          {ready && (
            <div className="space-y-4 text-sm">
              <dl className="grid grid-cols-2 gap-2">
                <Fact label="Questions" value={String(ready.questionCount)} />
                <Fact label="Time allowed" value={ready.durationMin ? `${ready.durationMin} minutes` : "No time limit"} />
                <Fact label="Pass mark" value={`${ready.passMark}%`} />
                <Fact label="Attempts left" value={String(attemptsLeft)} />
              </dl>
              {ready.instructions && <p className="rounded-xl bg-muted/60 p-3">{ready.instructions}</p>}
              <ul className="list-disc space-y-1 pl-5 text-muted-foreground">
                <li>You see one question at a time and can move back and forth freely.</li>
                <li>Your answers save as you go. If you lose connection, come back and continue.</li>
                {ready.durationMin > 0 && <li>The timer starts when you press Begin and keeps running if you leave. When time is up, your answers are submitted.</li>}
                <li>Starting uses one attempt.</li>
              </ul>
            </div>
          )}
          <DialogFooter>
            <Button variant="secondary" disabled={starting} onClick={() => setReady(null)}>Not now</Button>
            <Button disabled={starting} onClick={() => void begin()}>{starting ? <><Spinner /> Starting...</> : <><PlayCircle /> Begin</>}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function Fact({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
