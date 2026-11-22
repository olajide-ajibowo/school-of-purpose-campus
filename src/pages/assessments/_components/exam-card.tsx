import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { CheckCircle2, ChevronDown, Clock, HelpCircle, Lock, PlayCircle, RotateCcw, Target, Hourglass, Users } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { cn } from "@/lib/utils.ts";
import { bestScore, examState } from "../_lib/exam-status.ts";
import type { ExamRow, ExamState } from "../_lib/exam-status.ts";

const STATE: Record<ExamState, { label: string; tone: string; icon: typeof Target }> = {
  passed: { label: "Passed", tone: "bg-accent text-accent-foreground", icon: CheckCircle2 },
  resume: { label: "In progress", tone: "bg-primary text-primary-foreground", icon: PlayCircle },
  waiting: { label: "Awaiting marking", tone: "bg-secondary text-secondary-foreground", icon: Hourglass },
  retry: { label: "Try again", tone: "bg-muted text-foreground", icon: RotateCcw },
  locked: { label: "No attempts left", tone: "bg-muted text-muted-foreground", icon: Lock },
  new: { label: "Ready", tone: "bg-secondary text-secondary-foreground", icon: Target },
};

function Ring({ value, passMark, tone }: { value: number; passMark: number; tone: string }) {
  const r = 26;
  const c = 2 * Math.PI * r;
  return (
    <svg viewBox="0 0 64 64" className="size-16 shrink-0 -rotate-90" aria-hidden>
      <circle cx="32" cy="32" r={r} className="fill-none stroke-muted" strokeWidth="6" />
      <motion.circle
        cx="32" cy="32" r={r} fill="none" strokeWidth="6" strokeLinecap="round"
        className={tone} strokeDasharray={c}
        initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - Math.min(value, 100) / 100) }}
        transition={{ duration: 1, ease: "easeOut" }}
      />
      {/* Pass mark tick */}
      <circle cx={32 + r * Math.cos(2 * Math.PI * (passMark / 100))} cy={32 + r * Math.sin(2 * Math.PI * (passMark / 100))} r="2.5" className="fill-foreground" />
    </svg>
  );
}

type Props = { exam: ExamRow; index: number; onStart: () => void; onOpen: (id: string) => void };

// Final exams wait until every lesson in the programme is finished.
function FinalLock({ exam }: { exam: ExamRow }) {
  const total = exam.lessonsTotal ?? 0;
  const done = exam.lessonsDone ?? 0;
  return (
    <div className="space-y-2 rounded-xl border border-dashed p-3">
      <p className="flex items-center gap-2 text-sm font-medium"><Lock className="size-4 text-primary" /> Opens when you finish every lesson in the programme</p>
      <Progress value={total ? (done / total) * 100 : 0} className="h-2" />
      <p className="text-xs text-muted-foreground">{total ? `${done} of ${total} lessons done` : "Lessons are still being added"}</p>
    </div>
  );
}

export default function ExamCard({ exam, index, onStart, onOpen }: Props) {
  const [open, setOpen] = useState(false);
  const state = examState(exam);
  const meta = STATE[state];
  const best = bestScore(exam);
  const inProgress = exam.attempts.find((a) => a.status === "in_progress");
  const left = exam.maxAttempts - exam.attempts.length;
  const ringTone = state === "passed" ? "stroke-accent" : "stroke-primary";
  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: index * 0.05, duration: 0.35 }}
      whileHover={{ y: -2 }}
      className={cn("overflow-hidden rounded-2xl border border-foreground/10 bg-card/70 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.25)] backdrop-blur-xl", state === "passed" && "border-accent/60")}
    >
      <button type="button" onClick={() => setOpen((o) => !o)} className="flex w-full cursor-pointer items-center gap-4 p-4 text-left">
        <div className="relative">
          <Ring value={best ?? 0} passMark={exam.passMark} tone={ringTone} />
          <span className="absolute inset-0 flex items-center justify-center text-sm font-semibold">{best !== null ? `${best}%` : <meta.icon className="size-5 text-primary" />}</span>
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-muted-foreground">{exam.kind === "final" ? exam.programmeTitle || "Whole programme" : exam.courseTitle}</p>
          <p className="font-semibold leading-snug">{exam.title}</p>
          <div className="mt-1 flex flex-wrap gap-1.5">
            {exam.unlocked ? (
              <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium", meta.tone)}>
                <meta.icon className="size-3" /> {meta.label}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
                <Lock className="size-3" /> {exam.lessonsDone ?? 0} of {exam.lessonsTotal ?? 0} lessons
              </span>
            )}
            {exam.groupWork && <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium"><Users className="size-3" /> Group</span>}
          </div>
        </div>
        <ChevronDown className={cn("size-5 shrink-0 text-muted-foreground transition-transform", open && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
            <div className="space-y-4 border-t border-foreground/10 p-4">
              <div className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                <Fact icon={HelpCircle} label="Questions" value={String(exam.questionCount)} />
                <Fact icon={Clock} label="Time" value={exam.durationMin ? `${exam.durationMin} min` : "Untimed"} />
                <Fact icon={Target} label="Pass mark" value={`${exam.passMark}%`} />
                <Fact icon={RotateCcw} label="Attempts left" value={String(Math.max(left, 0))} />
              </div>
              {exam.instructions && <p className="rounded-xl bg-muted/60 p-3 text-sm">{exam.instructions}</p>}
              {exam.attempts.some((a) => a.status !== "in_progress") && (
                <div className="flex flex-wrap gap-2">
                  {exam.attempts.filter((a) => a.status !== "in_progress").map((a, i) => (
                    <Button key={a._id} size="sm" variant="secondary" onClick={() => onOpen(a._id)}>
                      Attempt {i + 1}: {a.status === "graded" ? `${a.score}%` : "awaiting marking"}
                    </Button>
                  ))}
                </div>
              )}
              {!exam.unlocked ? (
                <FinalLock exam={exam} />
              ) : inProgress ? (
                <Button className="w-full sm:w-auto" onClick={() => onOpen(inProgress._id)}><PlayCircle /> Resume attempt</Button>
              ) : left > 0 && state !== "passed" && state !== "waiting" ? (
                <Button className="w-full sm:w-auto" onClick={onStart}><PlayCircle /> {state === "retry" ? "Try again" : exam.kind === "assignment" ? "Start assignment" : "Start"}</Button>
              ) : null}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}

function Fact({ icon: Icon, label, value }: { icon: typeof Target; label: string; value: string }) {
  return (
    <div className="rounded-xl bg-secondary/60 p-2.5">
      <Icon className="mb-1 size-4 text-primary" />
      <p className="font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}
