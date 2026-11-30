import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { ArrowRight } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { cn } from "@/lib/utils.ts";
import { EXAM_KINDS, KIND_UI } from "@/lib/exam-kinds.ts";
import { bestScore, examState } from "@/pages/assessments/_lib/exam-status.ts";

const STATE_LABEL = { passed: "Passed", resume: "In progress", waiting: "Awaiting marking", retry: "Try again", locked: "No attempts left", new: "Ready" } as const;

// Class work and assignments for this course, shown under the lessons. Closed ones say so.
export default function CourseExams({ courseId }: { courseId: Id<"courses"> }) {
  const exams = useQuery(api.exams.attempts.available, {});
  const mine = (exams ?? []).filter((e) => e.courseId === courseId && e.kind !== "final");
  if (mine.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Class work and assignments</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {mine.map((e) => {
          const ui = KIND_UI[e.kind];
          const state = examState(e);
          const best = bestScore(e);
          return (
            <Link
              key={e._id}
              to="/assessments"
              className="group flex cursor-pointer items-center gap-3 rounded-2xl border border-foreground/10 bg-card p-4 shadow-[0_8px_24px_-14px_rgb(0_0_0/0.25)] transition-colors hover:border-primary/40"
            >
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", ui.tone)}><ui.icon className="size-5" /></span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{e.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {EXAM_KINDS[e.kind].label} · {!e.unlocked && e.attempts.length === 0 ? "Opens when your lecturer switches it on" : STATE_LABEL[state]}{best !== null ? ` · best ${best}%` : ""}
                </span>
              </span>
              <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" />
            </Link>
          );
        })}
      </div>
    </section>
  );
}
