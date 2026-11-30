import { CheckCircle2, ChevronRight, Hourglass, Lock, PlayCircle, RotateCcw, Users } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { bestScore, examState, levelOf } from "../_lib/exam-status.ts";
import type { ExamRow } from "../_lib/exam-status.ts";

type Props = { exam: ExamRow; onStart: () => void; onOpen: (id: string) => void };

export const examFacts = (exam: ExamRow) =>
  [
    `${exam.questionCount} question${exam.questionCount === 1 ? "" : "s"}`,
    exam.durationMin ? `${exam.durationMin} minutes` : "No time limit",
    `Pass mark ${exam.passMark}%`,
  ].join("  ·  ");

// One row per exam: what it is, where the student stands, and the one thing to do next.
export default function ExamCard({ exam, onStart, onOpen }: Props) {
  const state = examState(exam);
  const best = bestScore(exam);
  const inProgress = exam.attempts.find((a) => a.status === "in_progress");
  const finished = exam.attempts.filter((a) => a.status !== "in_progress");
  const left = Math.max(exam.maxAttempts - exam.attempts.length, 0);
  const closed = !exam.unlocked && !inProgress;
  const subtitle = exam.kind === "final" ? `Phase ${levelOf(exam)}: covers every course in the phase` : exam.courseTitle;

  let status: { text: string; className: string; icon: typeof Lock };
  if (state === "passed") status = { text: `Passed${best !== null ? ` · ${best}%` : ""}`, className: "text-chart-2", icon: CheckCircle2 };
  else if (inProgress) status = { text: "In progress", className: "text-primary", icon: PlayCircle };
  else if (state === "waiting") status = { text: "Submitted · awaiting marking", className: "text-muted-foreground", icon: Hourglass };
  else if (closed) status = { text: "Not open yet", className: "text-muted-foreground", icon: Lock };
  else if (state === "retry") status = { text: `Best ${best ?? 0}% · ${left} attempt${left === 1 ? "" : "s"} left`, className: "text-foreground", icon: RotateCcw };
  else if (state === "locked") status = { text: `Best ${best ?? 0}% · no attempts left`, className: "text-muted-foreground", icon: Lock };
  else status = { text: "Open now", className: "text-primary", icon: PlayCircle };

  return (
    <div className={cn("flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center", closed && "bg-muted/40")}>
      <div className="min-w-0 flex-1 space-y-1">
        <p className="text-xs text-muted-foreground">{subtitle}</p>
        <p className={cn("text-base font-semibold leading-snug", closed && "text-muted-foreground")}>{exam.title}</p>
        <p className="text-xs text-muted-foreground">{examFacts(exam)}</p>
        <p className={cn("flex items-center gap-1.5 pt-1 text-sm font-medium", status.className)}>
          <status.icon className="size-4" /> {status.text}
          {exam.groupWork && <span className="ml-2 inline-flex items-center gap-1 text-muted-foreground"><Users className="size-3.5" /> Group work</span>}
        </p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        {finished.map((a, i) => (
          <Button key={a._id} size="sm" variant="ghost" onClick={() => onOpen(a._id)}>
            {finished.length > 1 ? `Attempt ${i + 1}` : "View result"} <ChevronRight />
          </Button>
        ))}
        {inProgress ? (
          <Button onClick={() => onOpen(inProgress._id)}><PlayCircle /> Continue</Button>
        ) : closed ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-muted px-3 py-1.5 text-xs font-medium text-muted-foreground"><Lock className="size-3.5" /> Your lecturer will open it</span>
        ) : left > 0 && state !== "passed" && state !== "waiting" ? (
          <Button onClick={onStart}><PlayCircle /> {state === "retry" ? "Try again" : "Start"}</Button>
        ) : null}
      </div>
    </div>
  );
}
