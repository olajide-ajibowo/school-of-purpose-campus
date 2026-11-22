import { useQuery } from "convex/react";
import { ChevronDown, GraduationCap } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { levelName } from "@/lib/levels.ts";

const fmt = (n: number | null) => (n === null ? "-" : n.toFixed(2));

export default function GradeBreakdown() {
  const g = useQuery(api.grades.student.myGrades, {});

  if (g === undefined) return <Skeleton className="h-64 w-full rounded-2xl" />;

  if (g === null || g.courses.length === 0) {
    return (
      <div className="flex items-center gap-4 rounded-2xl border bg-card p-6">
        <GraduationCap className="size-8 shrink-0 text-primary" />
        <div>
          <p className="font-semibold">Your grades</p>
          <p className="text-sm text-muted-foreground">They appear here once you are enrolled and have exam or assessment results.</p>
        </div>
      </div>
    );
  }

  const graded = g.courses.filter((c) => c.total !== null).length;

  return (
    <div className="overflow-hidden rounded-2xl border bg-card">
      {/* Headline: one big number the student can read at a glance */}
      <div className="flex flex-wrap items-center gap-x-8 gap-y-4 bg-secondary/60 p-5 sm:p-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Cumulative GPA</p>
          <p className="font-serif text-5xl font-semibold leading-none">{fmt(g.cgpa)}<span className="ml-1 text-lg font-normal text-muted-foreground">/ 4.00</span></p>
          <p className="mt-1 text-xs text-muted-foreground">{graded} of {g.courses.length} courses graded</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {g.levels.map((l) => (
            <div key={l.level} className="min-w-24 rounded-xl bg-card px-4 py-2 text-center">
              <p className="text-xs text-muted-foreground">{levelName(l.level)}</p>
              <p className="font-serif text-xl font-semibold">{fmt(l.gpa)}</p>
            </div>
          ))}
        </div>
      </div>

      {/* Courses grouped by level; each group opens with one tap */}
      <div className="divide-y">
        {g.levels.map((l) => {
          const rows = g.courses.filter((c) => c.level === l.level);
          return (
            <Collapsible key={l.level}>
              <CollapsibleTrigger className="group flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/50 sm:px-6">
                <span>
                  <span className="block font-medium">{levelName(l.level)}</span>
                  <span className="text-xs text-muted-foreground">{rows.filter((c) => c.total !== null).length} of {rows.length} courses graded</span>
                </span>
                <span className="flex items-center gap-3">
                  <span className="font-serif text-lg font-semibold">{fmt(l.gpa)}</span>
                  <ChevronDown className="size-4 transition-transform group-data-[state=open]:rotate-180" />
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent>
                <ul className="divide-y border-t bg-muted/30">
                  {rows.map((c) => (
                    <li key={c.courseId} className="space-y-2 px-4 py-3 sm:px-6">
                      <div className="flex items-center justify-between gap-3">
                        <p className="min-w-0 flex-1 text-sm">{c.title}</p>
                        {c.total === null ? (
                          <span className="text-xs text-muted-foreground">Not graded yet</span>
                        ) : (
                          <span className="flex items-center gap-2 text-sm">
                            <span className="font-semibold">{c.total}%</span>
                            <span className="flex size-7 items-center justify-center rounded-full bg-primary text-xs font-bold text-primary-foreground">{c.letter}</span>
                          </span>
                        )}
                      </div>
                      {c.total !== null && (
                        <>
                          <div className="relative h-2 rounded-full bg-muted">
                            <div className={cn("h-full rounded-full", c.passed ? "bg-accent" : "bg-primary/50")} style={{ width: `${c.total}%` }} />
                            <div className="absolute -top-1 h-4 w-0.5 bg-foreground/40" style={{ left: `${g.passMark}%` }} />
                          </div>
                          <p className="text-xs text-muted-foreground">{c.passed ? "Passed" : `Needs ${g.passMark}% to pass`}</p>
                        </>
                      )}
                    </li>
                  ))}
                </ul>
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </div>

      <details className="border-t p-4 text-xs text-muted-foreground sm:px-6">
        <summary className="cursor-pointer font-medium text-foreground">How grades are worked out</summary>
        <div className="mt-2 space-y-1">
          <p>The vertical mark on each bar is the {g.passMark}% pass mark.</p>
          <p>Course score: exams {g.weights.exams}%, assessments {g.weights.assessments}%, class attendance {g.weights.attendance}%, participation {g.weights.participation}%. Lecturers record attendance and participation.</p>
          <p>Scale: A 90+ = 4, B 80+ = 3, C 70+ = 2, D 60+ = 1.</p>
        </div>
      </details>
    </div>
  );
}
