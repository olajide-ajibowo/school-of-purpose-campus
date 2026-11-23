import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { motion } from "motion/react";
import { ClipboardCheck, Trophy } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { cn } from "@/lib/utils.ts";
import ExamCard from "./_components/exam-card.tsx";
import RepeatClasses from "@/components/repeat-classes.tsx";
import { LEVELS, examState, levelOf } from "./_lib/exam-status.ts";
import { EXAM_KINDS, EXAM_KIND_LIST, KIND_UI, type ExamKind } from "@/lib/exam-kinds.ts";

const STUDENT_BLURB: Record<ExamKind, string> = {
  classwork: "Practice on what you were taught in each course.",
  assignment: "Written or group work. A lecturer marks it and gives feedback.",
  final: "One exam for the whole programme. It opens when you have finished every lesson.",
};

export default function AssessmentsPage() {
  const exams = useQuery(api.exams.attempts.available, {});
  const start = useMutation(api.exams.attempts.start);
  const navigate = useNavigate();
  const [level, setLevel] = useState<number>(0);
  const begin = async (examId: Id<"exams">) => {
    try {
      navigate(`/assessments/${await start({ examId })}`);
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not start");
    }
  };

  const total = exams?.length ?? 0;
  const passed = exams?.filter((e) => examState(e) === "passed").length ?? 0;
  const pct = total ? Math.round((passed / total) * 100) : 0;
  const shown = (exams ?? []).filter((e) => level === 0 || e.kind === "final" || levelOf(e) === level);

  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}
        className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-primary/70 p-6 text-primary-foreground"
      >
        <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 8, repeat: Infinity }} className="absolute -right-10 -top-10 size-44 rounded-full bg-accent/30 blur-2xl" />
        <div className="relative space-y-3">
          <div className="flex items-center gap-2"><Trophy className="size-6 text-accent" /><h1 className="text-3xl font-semibold">Assessments</h1></div>
          <p className="text-sm opacity-90">Class work, assignments and final exams for your courses. Tap one to see the details and begin.</p>
          <div>
            <div className="mb-1 flex justify-between text-xs"><span>{passed} of {total} passed</span><span>{pct}%</span></div>
            <div className="h-2.5 overflow-hidden rounded-full bg-primary-foreground/20">
              <motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 1, ease: "easeOut" }} />
            </div>
          </div>
        </div>
      </motion.div>

      <RepeatClasses />

      <div className="flex flex-wrap gap-2">
        {[{ n: 0, name: "All" }, ...LEVELS].map((l) => (
          <button
            key={l.n} type="button" onClick={() => setLevel(l.n)}
            className={cn("cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors", level === l.n ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/70")}
          >
            {l.name}
          </button>
        ))}
      </div>

      {exams === undefined ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>
      ) : shown.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><ClipboardCheck /></EmptyMedia>
            <EmptyTitle>Nothing open yet</EmptyTitle>
            <EmptyDescription>Class work, assignments and exams appear here when your lecturers open them.</EmptyDescription>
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
                <div className="flex items-center gap-3">
                  <span className={cn("flex size-9 items-center justify-center rounded-xl", ui.tone)}><ui.icon className="size-4" /></span>
                  <div>
                    <h2 className="text-lg font-semibold">{EXAM_KINDS[k].plural}</h2>
                    <p className="text-xs text-muted-foreground">{STUDENT_BLURB[k]}</p>
                  </div>
                </div>
                <div className="grid gap-3 md:grid-cols-2">
                  {group.map((e, i) => (
                    <ExamCard key={e._id} exam={e} index={i} onStart={() => begin(e._id)} onOpen={(id) => navigate(`/assessments/${id}`)} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
