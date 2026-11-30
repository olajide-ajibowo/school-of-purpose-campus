import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import type { FunctionReturnType } from "convex/server";
import { ArrowLeft, Check, CheckCircle2, ChevronLeft, ChevronRight, Hourglass, Timer, Users, XCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx";
import { useDebouncedCallback } from "@/hooks/use-debounce.ts";
import { cn } from "@/lib/utils.ts";
import { EXAM_KINDS } from "@/lib/exam-kinds.ts";

const GLASS = "rounded-2xl border bg-card p-5";

const errorText = (e: unknown, fallback: string) => (e instanceof ConvexError ? (e.data as { message: string }).message : fallback);

function Countdown({ deadline, onEnd }: { deadline: string; onEnd: () => void }) {
  const [left, setLeft] = useState(() => new Date(deadline).getTime() - Date.now());
  const ended = useRef(false);
  useEffect(() => {
    const t = setInterval(() => setLeft(new Date(deadline).getTime() - Date.now()), 1000);
    return () => clearInterval(t);
  }, [deadline]);
  useEffect(() => {
    // Fire once only, even though the parent re-renders while submitting.
    if (left <= 0 && !ended.current) {
      ended.current = true;
      onEnd();
    }
  }, [left, onEnd]);
  const s = Math.max(0, Math.floor(left / 1000));
  return (
    <span className={cn("flex items-center gap-1 rounded-full px-2.5 py-1 font-mono font-semibold", s < 60 ? "bg-destructive/15 text-destructive" : "bg-muted")}>
      <Timer className="size-4" /> {Math.floor(s / 60)}:{String(s % 60).padStart(2, "0")}
    </span>
  );
}

const isAnswered = (v: string[] | undefined) => !!v && v.some((x) => x.trim() !== "");

export default function AttemptPage() {
  const { attemptId } = useParams<{ attemptId: string }>();
  const id = attemptId as Id<"examAttempts">;
  const data = useQuery(api.exams.attempts.get, { attemptId: id });
  const save = useMutation(api.exams.attempts.save);
  const submit = useMutation(api.exams.attempts.submit);
  // Local edits so typing stays smooth; changes are saved to the server in the background.
  const [draft, setDraft] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(0);
  const [confirming, setConfirming] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [typing, setTyping] = useState(false);
  const [current, setCurrent] = useState(0);
  const [reviewing, setReviewing] = useState(false);
  const pending = useRef(new Map<Id<"questionBank">, string[]>());

  const flush = async () => {
    setTyping(false);
    const entries = [...pending.current.entries()];
    pending.current.clear();
    if (entries.length === 0) return true;
    setBusy((b) => b + 1);
    try {
      await Promise.all(entries.map(([questionId, value]) => save({ attemptId: id, questionId, value })));
      return true;
    } catch (e) {
      toast.error(errorText(e, "Could not save your answer"));
      return false;
    } finally {
      setBusy((b) => b - 1);
    }
  };
  // Typed answers wait for a short pause so every keystroke is not a separate save.
  const flushSoon = useDebouncedCallback(() => void flush(), 700);
  // Save anything still waiting if the student leaves the page mid-typing.
  useEffect(() => () => void flushSoon.flush(), [flushSoon]);

  if (data === undefined) return <div className="mx-auto max-w-3xl space-y-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 rounded-2xl" />)}</div>;
  if (data === null) {
    return (
      <div className="mx-auto max-w-md space-y-3 py-16 text-center">
        <p className="font-semibold">This attempt could not be found.</p>
        <Button asChild variant="secondary"><Link to="/assessments">Back to assessments</Link></Button>
      </div>
    );
  }

  const live = data.attempt.status === "in_progress" && !submitting;
  const value = (qid: string): string[] => draft[qid] ?? data.answers[qid] ?? [];
  const answered = data.questions.filter((q) => isAnswered(value(q._id))).length;
  const unanswered = data.questions.length - answered;
  const dirty = busy > 0 || typing;

  const change = (qid: Id<"questionBank">, v: string[], typed = false) => {
    setDraft((d) => ({ ...d, [qid]: v }));
    pending.current.set(qid, v);
    if (typed) {
      setTyping(true);
      flushSoon();
    } else {
      flushSoon.cancel();
      void flush();
    }
  };

  const finish = async () => {
    if (submitting) return;
    setSubmitting(true);
    flushSoon.cancel();
    await flush();
    try {
      await submit({ attemptId: id });
    } catch (e) {
      toast.error(errorText(e, "Could not submit"));
    } finally {
      setSubmitting(false);
      setConfirming(false);
    }
  };
  const askFinish = () => (unanswered > 0 ? setConfirming(true) : void finish());
  const kindLabel = EXAM_KINDS[data.exam.kind].label;

  const total = data.questions.length;
  const idx = Math.min(current, Math.max(total - 1, 0));
  const q = data.questions[idx];
  const go = (n: number) => {
    setReviewing(false);
    setCurrent(Math.max(0, Math.min(total - 1, n)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-24">
      <Link to="/assessments" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All assessments</Link>

      <div className="sticky top-16 z-20 space-y-2 rounded-2xl border bg-card/95 p-3 shadow-sm backdrop-blur">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{kindLabel}</p>
            <p className="truncate font-semibold">{data.exam.title}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-sm">
            {live && <span className="hidden text-xs text-muted-foreground sm:inline">{dirty ? "Saving..." : "Answers saved"}</span>}
            {live && data.attempt.deadline && <Countdown deadline={data.attempt.deadline} onEnd={() => void finish()} />}
          </div>
        </div>
        {live && (
          <div className="flex items-center gap-3">
            <Progress value={total ? (answered / total) * 100 : 0} className="h-2 flex-1" />
            <span className="text-xs font-medium text-muted-foreground">{answered} of {total} answered</span>
          </div>
        )}
      </div>

      {data.attempt.status !== "in_progress" && <ResultPanel data={data} />}

      {live && (data.exam.instructions || data.exam.groupWork) && idx === 0 && !reviewing && (
        <div className="space-y-2 rounded-2xl border bg-muted/40 p-4 text-sm">
          {data.exam.groupWork && <p className="flex items-center gap-2 font-semibold text-primary"><Users className="size-4" /> Group assignment: work on this with your group, then each member submits the group's answer.</p>}
          {data.exam.instructions && <p className="whitespace-pre-wrap">{data.exam.instructions}</p>}
        </div>
      )}

      {live && q && !reviewing && (
        <>
          <QuestionCard q={q} n={idx + 1} total={total} value={value(q._id)} live onChange={(v, typed) => change(q._id, v, typed)} />
          <div className="flex items-center justify-between gap-2">
            <Button variant="secondary" size="lg" disabled={idx === 0} onClick={() => go(idx - 1)}><ChevronLeft /> Previous</Button>
            {idx < total - 1 ? (
              <Button size="lg" onClick={() => go(idx + 1)}>Next <ChevronRight /></Button>
            ) : (
              <Button size="lg" onClick={() => setReviewing(true)}>Review and submit <ChevronRight /></Button>
            )}
          </div>
          <Navigator questions={data.questions} current={idx} isDone={(id) => isAnswered(value(id))} onPick={go} />
        </>
      )}

      {live && reviewing && (
        <div className="space-y-4 rounded-2xl border bg-card p-5">
          <div>
            <p className="font-serif text-2xl font-semibold">Ready to submit?</p>
            <p className="text-sm text-muted-foreground">
              {unanswered === 0 ? "You have answered every question." : `${unanswered} question${unanswered === 1 ? " is" : "s are"} not answered yet. Tap a number to go back to it.`}
            </p>
          </div>
          <Navigator questions={data.questions} current={-1} isDone={(id) => isAnswered(value(id))} onPick={go} bare />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
            <Button variant="secondary" size="lg" onClick={() => go(total - 1)}><ChevronLeft /> Back to the questions</Button>
            <Button size="lg" disabled={submitting} onClick={askFinish}>
              {submitting ? <><Spinner /> Submitting...</> : data.exam.kind === "assignment" ? "Submit assignment" : "Submit my answers"}
            </Button>
          </div>
        </div>
      )}

      {!live && data.questions.map((qq, i) => (
        <QuestionCard key={qq._id} q={qq} n={i + 1} total={total} value={value(qq._id)} live={false} onChange={() => {}} />
      ))}

      <AlertDialog open={confirming} onOpenChange={setConfirming}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Submit with {unanswered} unanswered?</AlertDialogTitle>
            <AlertDialogDescription>Unanswered questions get no marks. You cannot change your answers after submitting.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel variant="secondary">Keep working</AlertDialogCancel>
            <AlertDialogAction onClick={(e) => { e.preventDefault(); void finish(); }} disabled={submitting}>Submit anyway</AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

type Question = AttemptData["questions"][number];
const LETTERS = "ABCDEFGH";

function QuestionCard({ q, n, total, value: v, live, onChange }: { q: Question; n: number; total: number; value: string[]; live: boolean; onChange: (v: string[], typed?: boolean) => void }) {
  const full = q.awarded !== null && q.awarded >= q.marks;
  const hint = q.type === "multi" ? "Choose all that apply" : q.type === "single" ? "Choose one answer" : q.type === "truefalse" ? "True or false" : q.type === "short" ? "Type a short answer" : "Write your answer";
  return (
    <div className={cn("space-y-4 rounded-2xl border bg-card p-5 sm:p-6", q.awarded !== null && (full ? "border-chart-2/60" : "border-destructive/40"))}>
      <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
        <span className="font-semibold uppercase tracking-wide text-primary">Question {n} of {total}</span>
        <span>{q.marks} mark{q.marks === 1 ? "" : "s"}</span>
      </div>
      <p className="whitespace-pre-wrap break-words text-lg font-medium leading-relaxed">{q.prompt}</p>
      <p className="text-sm text-muted-foreground">{hint}</p>

      {q.type === "truefalse" && (
        <div className="grid grid-cols-2 gap-3">
          {q.options.map((o) => {
            const on = v[0] === o.idx;
            return (
              <button key={o.idx} type="button" disabled={!live} aria-pressed={on} onClick={() => onChange([o.idx])}
                className={cn("rounded-xl border-2 px-4 py-4 text-base font-semibold transition-colors", live && "cursor-pointer hover:border-primary/50", on ? "border-primary bg-primary/10 text-primary" : "border-border")}>
                {o.text}
              </button>
            );
          })}
        </div>
      )}

      {(q.type === "single" || q.type === "multi") && (
        <div className="grid gap-2.5" role={q.type === "single" ? "radiogroup" : "group"}>
          {q.options.map((o, i) => {
            const on = q.type === "single" ? v[0] === o.idx : v.includes(o.idx);
            const pick = () => onChange(q.type === "single" ? [o.idx] : on ? v.filter((x) => x !== o.idx) : [...v, o.idx]);
            return (
              <button key={o.idx} type="button" disabled={!live} role={q.type === "single" ? "radio" : "checkbox"} aria-checked={on} onClick={pick}
                className={cn("flex w-full items-start gap-3 rounded-xl border-2 p-3.5 text-left text-base transition-colors", live && "cursor-pointer hover:border-primary/50", on ? "border-primary bg-primary/10" : "border-border")}>
                <span className={cn("flex size-7 shrink-0 items-center justify-center text-sm font-semibold", q.type === "single" ? "rounded-full" : "rounded-md", on ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground")}>
                  {on && q.type === "multi" ? <Check className="size-4" /> : LETTERS[i]}
                </span>
                <span className="pt-0.5">{o.text}</span>
              </button>
            );
          })}
        </div>
      )}

      {q.type === "short" && <Input className="h-12 text-base" disabled={!live} value={v[0] ?? ""} onChange={(e) => onChange([e.target.value], true)} placeholder="Your answer" />}
      {q.type === "essay" && (
        <div className="space-y-1">
          <Textarea rows={10} className="text-base leading-relaxed" disabled={!live} value={v[0] ?? ""} onChange={(e) => onChange([e.target.value], true)} placeholder="Write your answer here" />
          <p className="text-right text-xs text-muted-foreground">{(v[0] ?? "").trim().split(/\s+/).filter(Boolean).length} words</p>
        </div>
      )}
      {q.awarded !== null && <p className={cn("text-sm font-medium", full ? "text-chart-2" : "text-muted-foreground")}>Marks: {q.awarded} of {q.marks}</p>}
    </div>
  );
}

function Navigator({ questions, current, isDone, onPick, bare }: { questions: Question[]; current: number; isDone: (id: Id<"questionBank">) => boolean; onPick: (i: number) => void; bare?: boolean }) {
  return (
    <div className={cn(!bare && "rounded-2xl border bg-card p-4")}>
      {!bare && <p className="mb-3 text-sm font-medium">All questions <span className="font-normal text-muted-foreground">(filled = answered)</span></p>}
      <div className="flex flex-wrap gap-2">
        {questions.map((qq, i) => {
          const done = isDone(qq._id);
          return (
            <button key={qq._id} type="button" onClick={() => onPick(i)} aria-label={`Question ${i + 1}${done ? ", answered" : ", not answered"}`}
              className={cn("size-10 cursor-pointer rounded-lg border-2 text-sm font-semibold transition-colors",
                done ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:border-primary/50",
                i === current && "ring-2 ring-accent ring-offset-2 ring-offset-background")}>
              {i + 1}
            </button>
          );
        })}
      </div>
    </div>
  );
}

type AttemptData = NonNullable<FunctionReturnType<typeof api.exams.attempts.get>>;

function ResultPanel({ data }: { data: AttemptData }) {
  const { attempt, exam } = data;
  if (attempt.status !== "graded") {
    return (
      <div className={cn(GLASS, "flex items-start gap-3")}>
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground"><Hourglass className="size-5" /></span>
        <div>
          <p className="font-semibold">Submitted</p>
          <p className="text-sm text-muted-foreground">A lecturer will mark your written answers. You will get a notification when your result is ready.</p>
        </div>
      </div>
    );
  }
  const Icon = attempt.passed ? CheckCircle2 : XCircle;
  return (
    <div className={cn(GLASS, "space-y-2", attempt.passed && "border-chart-2/60")}>
      <div className="flex items-center gap-3">
        <Icon className={cn("size-8", attempt.passed ? "text-chart-2" : "text-destructive")} />
        <div>
          <p className="text-2xl font-semibold">{attempt.score}%</p>
          <p className="text-sm text-muted-foreground">{attempt.passed ? "Passed" : "Not passed yet"} · pass mark {exam.passMark}%</p>
        </div>
      </div>
      {attempt.feedback && <p className="rounded-xl bg-muted/60 p-3 text-sm"><span className="font-medium">Lecturer feedback: </span>{attempt.feedback}</p>}
    </div>
  );
}
