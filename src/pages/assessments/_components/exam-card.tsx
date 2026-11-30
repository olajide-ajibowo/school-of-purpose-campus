import { CheckCircle2, GraduationCap, Hourglass, Lock, PenLine, BookOpenCheck, PlayCircle, RotateCcw, Users } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { bestScore, examState } from "../_lib/exam-status.ts";
import type { ExamRow } from "../_lib/exam-status.ts";

type Props = { exam: ExamRow; onStart: () => void; onOpen: (id: string) => void };

export const examFacts = (exam: ExamRow) =>
  [`${exam.questionCount} question${exam.questionCount === 1 ? "" : "s"}`, exam.durationMin ? `${exam.durationMin} min` : "No time limit", `Pass ${exam.passMark}%`];

type Status = { text: string; tone: "done" | "live" | "wait" | "closed" | "plain"; icon: typeof Lock };

function statusOf(exam: ExamRow): { status: Status; action: "start" | "retry" | "continue" | null; resumeId?: string } {
  const state = examState(exam);
  const best = bestScore(exam);
  const inProgress = exam.attempts.find((a) => a.status === "in_progress");
  const left = Math.max(exam.maxAttempts - exam.attempts.length, 0);
  if (state === "passed") return { status: { text: best !== null ? `Passed · ${best}%` : "Passed", tone: "done", icon: CheckCircle2 }, action: null };
  if (inProgress) return { status: { text: "In progress", tone: "live", icon: PlayCircle }, action: "continue", resumeId: inProgress._id };
  if (state === "waiting") return { status: { text: "Awaiting marking", tone: "wait", icon: Hourglass }, action: null };
  if (!exam.unlocked) return { status: { text: "Not open yet", tone: "closed", icon: Lock }, action: null };
  if (state === "retry") return { status: { text: `Best ${best ?? 0}% · ${left} left`, tone: "plain", icon: RotateCcw }, action: "retry" };
  if (state === "locked") return { status: { text: `Best ${best ?? 0}%`, tone: "plain", icon: Lock }, action: null };
  return { status: { text: "Open now", tone: "live", icon: PlayCircle }, action: "start" };
}

const TONE: Record<Status["tone"], string> = {
  done: "bg-chart-2/15 text-chart-2",
  live: "bg-primary/12 text-primary",
  wait: "bg-secondary text-secondary-foreground",
  closed: "bg-muted text-muted-foreground",
  plain: "bg-muted text-foreground",
};

function Pill({ s, className }: { s: Status; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold", TONE[s.tone], className)}>
      <s.icon className="size-3.5" /> {s.text}
    </span>
  );
}

function Action({ exam, onStart, onOpen, light }: Props & { light?: boolean }) {
  const { action, resumeId } = statusOf(exam);
  const finished = exam.attempts.filter((a) => a.status !== "in_progress");
  const last = finished[finished.length - 1];
  return (
    <div className="flex items-center gap-2">
      {last && !action && <Button size="sm" variant={light ? "secondary" : "outline"} onClick={() => onOpen(last._id)}>View result</Button>}
      {action === "continue" && resumeId && <Button size="sm" variant={light ? "secondary" : "default"} onClick={() => onOpen(resumeId)}>Continue</Button>}
      {(action === "start" || action === "retry") && <Button size="sm" variant={light ? "secondary" : "default"} onClick={onStart}>{action === "retry" ? "Try again" : "Start"}</Button>}
    </div>
  );
}

// One line inside a course card: class work or assignment.
export function TaskRow(props: Props) {
  const { exam } = props;
  const { status } = statusOf(exam);
  const Icon = exam.kind === "assignment" ? PenLine : BookOpenCheck;
  const closed = status.tone === "closed";
  return (
    <div className="flex items-center gap-3 py-3">
      <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", closed ? "bg-muted text-muted-foreground" : "bg-primary/10 text-primary")}>
        <Icon className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="flex items-center gap-2 font-medium">
          {exam.kind === "assignment" ? "Assignment" : "Class work"}
          {exam.groupWork && <Users className="size-3.5 text-muted-foreground" aria-label="Group work" />}
        </p>
        <p className="text-xs text-muted-foreground">{examFacts(exam).join(" · ")}</p>
      </div>
      <div className="flex shrink-0 flex-col items-end gap-1.5 sm:flex-row sm:items-center sm:gap-3">
        <Pill s={status} />
        <Action {...props} />
      </div>
    </div>
  );
}

// The phase final: a wider, stronger card that closes each phase.
export function FinalCard(props: Props & { phaseName: string }) {
  const { exam, phaseName } = props;
  const { status } = statusOf(exam);
  return (
    <div className="brand-surface relative isolate overflow-hidden rounded-3xl bg-[linear-gradient(135deg,var(--sidebar),var(--primary)_70%)] p-5 text-sidebar-foreground shadow-lg sm:p-6">
      <GraduationCap aria-hidden className="absolute -bottom-6 -right-4 -z-10 size-36 opacity-10" />
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest opacity-75">{phaseName} final exam</p>
          <p className="font-serif text-2xl font-semibold">{exam.title}</p>
          <p className="text-sm opacity-85">Covers every course in this phase · {examFacts(exam).join(" · ")}</p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <Pill s={status} className="bg-white/15 text-sidebar-foreground" />
          <Action {...props} light />
        </div>
      </div>
    </div>
  );
}
