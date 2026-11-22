import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import type { FunctionReturnType } from "convex/server";
import { ArrowLeft, CheckCircle2, Hourglass, Timer, Users, XCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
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

const GLASS = "rounded-2xl border border-foreground/10 bg-card/70 p-5 shadow-[0_8px_24px_-10px_rgb(0_0_0/0.2)] backdrop-blur-xl";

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

  return (
    <div className="mx-auto max-w-3xl space-y-4 pb-10">
      <Link to="/assessments" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All assessments</Link>

      <div className="sticky top-16 z-20 space-y-2 rounded-2xl border border-foreground/10 bg-card/85 p-3 backdrop-blur-xl">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs text-muted-foreground">{kindLabel}</p>
            <p className="truncate font-semibold">{data.exam.title}</p>
          </div>
          <div className="flex shrink-0 items-center gap-3 text-sm">
            {live && <span className="hidden text-muted-foreground sm:inline">{dirty ? "Saving..." : "All answers saved"}</span>}
            {live && data.attempt.deadline && <Countdown deadline={data.attempt.deadline} onEnd={() => void finish()} />}
          </div>
        </div>
        {live && (
          <div className="flex items-center gap-3">
            <Progress value={data.questions.length ? (answered / data.questions.length) * 100 : 0} className="h-1.5 flex-1" />
            <span className="text-xs text-muted-foreground">{answered}/{data.questions.length} answered</span>
          </div>
        )}
      </div>

      {data.attempt.status !== "in_progress" && <ResultPanel data={data} />}

      {live && (data.exam.instructions || data.exam.groupWork) && (
        <div className={cn(GLASS, "space-y-2 text-sm")}>
          {data.exam.groupWork && <p className="flex items-center gap-2 font-semibold text-primary"><Users className="size-4" /> Group assignment: work on this with your group, then each member submits the group's answer.</p>}
          {data.exam.instructions && <p className="whitespace-pre-wrap">{data.exam.instructions}</p>}
        </div>
      )}

      {data.questions.map((q, i) => {
        const v = value(q._id);
        const full = q.awarded !== null && q.awarded >= q.marks;
        return (
          <div key={q._id} className={cn(GLASS, "space-y-3", q.awarded !== null && (full ? "border-chart-2/50" : "border-destructive/40"))}>
            <p className="break-words font-medium">
              {i + 1}. {q.prompt}{" "}
              <span className="text-xs font-normal text-muted-foreground">({q.marks} mark{q.marks === 1 ? "" : "s"}{q.type === "multi" ? ", choose all that apply" : ""})</span>
            </p>
            {(q.type === "single" || q.type === "truefalse") && (
              <div className="grid gap-2">
                {q.options.map((o) => (
                  <label key={o.idx} className={cn("flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors", live && "cursor-pointer hover:bg-muted", v[0] === o.idx && "border-primary bg-primary/5")}>
                    <input type="radio" name={q._id} className="size-4 accent-primary" disabled={!live} checked={v[0] === o.idx} onChange={() => change(q._id, [o.idx])} />
                    {o.text}
                  </label>
                ))}
              </div>
            )}
            {q.type === "multi" && (
              <div className="grid gap-2">
                {q.options.map((o) => (
                  <label key={o.idx} className={cn("flex items-center gap-3 rounded-xl border px-3 py-2.5 text-sm transition-colors", live && "cursor-pointer hover:bg-muted", v.includes(o.idx) && "border-primary bg-primary/5")}>
                    <Checkbox disabled={!live} checked={v.includes(o.idx)} onCheckedChange={(c) => change(q._id, c ? [...v, o.idx] : v.filter((x) => x !== o.idx))} />
                    {o.text}
                  </label>
                ))}
              </div>
            )}
            {q.type === "short" && <Input disabled={!live} value={v[0] ?? ""} onChange={(e) => change(q._id, [e.target.value], true)} placeholder="Your answer" />}
            {q.type === "essay" && (
              <div className="space-y-1">
                <Textarea rows={8} disabled={!live} value={v[0] ?? ""} onChange={(e) => change(q._id, [e.target.value], true)} placeholder="Write your answer" />
                <p className="text-right text-xs text-muted-foreground">{(v[0] ?? "").trim().split(/\s+/).filter(Boolean).length} words</p>
              </div>
            )}
            {q.awarded !== null && <p className={cn("text-xs font-medium", full ? "text-chart-2" : "text-muted-foreground")}>Marks: {q.awarded} / {q.marks}</p>}
          </div>
        );
      })}

      {data.attempt.status === "in_progress" && (
        <Button size="lg" className="w-full sm:w-auto" disabled={submitting} onClick={askFinish}>
          {submitting ? <><Spinner /> Submitting...</> : data.exam.kind === "assignment" ? "Submit assignment" : "Submit"}
        </Button>
      )}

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
