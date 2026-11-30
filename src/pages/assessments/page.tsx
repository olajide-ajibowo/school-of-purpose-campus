import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ClipboardCheck, PlayCircle } from "lucide-react";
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
import ExamCard from "./_components/exam-card.tsx";
import RepeatClasses from "@/components/repeat-classes.tsx";
import { LEVELS, examState, levelOf, type ExamRow } from "./_lib/exam-status.ts";
import { EXAM_KINDS, EXAM_KIND_LIST, KIND_UI, type ExamKind } from "@/lib/exam-kinds.ts";

const STUDENT_BLURB: Record<ExamKind, string> = {
  classwork: "Short questions on what was taught. Opened by your lecturer during or after the class.",
  assignment: "Written answers that apply the teaching to your life. Your lecturer marks them.",
  final: "One exam at the end of each phase, covering all its courses. Opened at exam time.",
};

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
  const shown = all.filter((e) => level === 0 || levelOf(e) === level).sort((a, b) => a.title.localeCompare(b.title, undefined, { numeric: true }));
  const attemptsLeft = ready ? Math.max(ready.maxAttempts - ready.attempts.length, 0) : 0;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="space-y-4 rounded-3xl border bg-card p-6">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Assessments</h1>
          <p className="mt-1 text-sm text-muted-foreground">Your class work, assignments and phase exams. Each one opens when your lecturer switches it on.</p>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Stat label="Open now" value={openNow} highlight />
          <Stat label="Passed" value={passed} />
          <Stat label="In total" value={all.length} />
        </div>
      </div>

      <RepeatClasses />

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Phase">
        {[{ n: 0, name: "All phases" }, ...LEVELS.map((l) => ({ n: l.n, name: `Phase ${l.n}: ${l.name}` }))].map((l) => (
          <button
            key={l.n} type="button" role="tab" aria-selected={level === l.n} onClick={() => setLevel(l.n)}
            className={cn("cursor-pointer rounded-full border px-4 py-1.5 text-sm font-medium transition-colors", level === l.n ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted")}
          >
            {l.name}
          </button>
        ))}
      </div>

      {exams === undefined ? (
        <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : shown.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon"><ClipboardCheck /></EmptyMedia>
            <EmptyTitle>Nothing here yet</EmptyTitle>
            <EmptyDescription>Class work, assignments and exams for your courses will be listed here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-8">
          {EXAM_KIND_LIST.map((k) => {
            const group = shown.filter((e) => e.kind === k);
            if (group.length === 0) return null;
            const ui = KIND_UI[k];
            return (
              <section key={k} className="space-y-3">
                <div className="flex items-start gap-3">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ui.icon className="size-4" /></span>
                  <div>
                    <h2 className="text-lg font-semibold">{EXAM_KINDS[k].plural}</h2>
                    <p className="text-sm text-muted-foreground">{STUDENT_BLURB[k]}</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {group.map((e) => (
                    <ExamCard key={e._id} exam={e} onStart={() => setReady(e)} onOpen={(id) => navigate(`/assessments/${id}`)} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Dialog open={ready !== null} onOpenChange={(o) => !o && !starting && setReady(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle className="font-serif text-2xl">{ready?.title}</DialogTitle>
            <DialogDescription>Read this before you begin.</DialogDescription>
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

function Stat({ label, value, highlight }: { label: string; value: number; highlight?: boolean }) {
  return (
    <div className={cn("rounded-2xl p-3", highlight ? "bg-primary text-primary-foreground" : "bg-muted/60")}>
      <p className="text-2xl font-semibold">{value}</p>
      <p className={cn("text-xs", highlight ? "opacity-90" : "text-muted-foreground")}>{label}</p>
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
