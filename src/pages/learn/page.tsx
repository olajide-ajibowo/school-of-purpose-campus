import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { ArrowRight, Check, Lock, Play } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";
import { levelBlurb, levelName, levelTagline } from "@/lib/levels.ts";

// One colour per phase, the same family as the dashboard tiles.
const PHASE: Record<number, { tile: string; ring: string; chip: string; button: string }> = {
  100: { tile: "bg-[#DFF5E7] text-[#123D26]", ring: "ring-[#123D26]", chip: "bg-[#123D26] text-[#DFF5E7]", button: "bg-[#123D26] text-[#DFF5E7]" },
  200: { tile: "bg-[#FCE4F0] text-[#5A1638]", ring: "ring-[#5A1638]", chip: "bg-[#5A1638] text-[#FCE4F0]", button: "bg-[#5A1638] text-[#FCE4F0]" },
  300: { tile: "bg-[#EDE3F7] text-[#2E1147]", ring: "ring-[#2E1147]", chip: "bg-[#2E1147] text-[#EDE3F7]", button: "bg-[#2E1147] text-[#EDE3F7]" },
  400: { tile: "bg-[#FFF1D6] text-[#4D3405]", ring: "ring-[#4D3405]", chip: "bg-[#4D3405] text-[#FFF1D6]", button: "bg-[#4D3405] text-[#FFF1D6]" },
};
const phase = (level: number) => PHASE[level] ?? PHASE[100]!;

type Prog = Record<string, { done: number; total: number }>;

// Course outcomes are written about "the student"; speak to the student instead.
// Only the opening words change.
function toYou(text: string) {
  const out = text
    .replace(/^The student can /, "You will ")
    .replace(/^The student has /, "You will have ")
    .replace(/^The student writes /, "You will write ")
    .replace(/^The student /, "You ")
    .replace(/\bthe student's\b/g, "your")
    .replace(/\btheir own\b/g, "your own")
    .replace(/, and has /, ", and have ")
    .replace(/\bthe blueprint sheet\b/g, "your blueprint sheet");
  return out.startsWith("You ") ? out.replace(/\btheir\b/g, "your") : out;
}

export default function LearnPage() {
  const { isStaff } = useViewer();
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  const programmes = useQuery(api.academics.catalog.listProgrammes, {});

  if (enrolments === undefined || programmes === undefined) return <Skeleton className="h-80 w-full rounded-[2rem]" />;
  const ids = isStaff
    ? programmes.map((p) => p._id)
    : [...new Set(enrolments.filter((e) => e.enrolment.status !== "withdrawn").map((e) => e.enrolment.programmeId))];

  if (ids.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><Lock /></EmptyMedia>
          <EmptyTitle>Enrol to start learning</EmptyTitle>
          <EmptyDescription>Join a cohort at the Admissions Gate to unlock your courses.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent><Button asChild><Link to="/admissions">Go to Admissions</Link></Button></EmptyContent>
      </Empty>
    );
  }
  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-16">
      <h1 className="sr-only">Learn</h1>
      {ids.map((id) => <Programme key={id} programmeId={id} />)}
    </div>
  );
}

function Programme({ programmeId }: { programmeId: Id<"programmes"> }) {
  const data = useQuery(api.academics.catalog.getProgramme, { programmeId });
  const progress = useQuery(api.academics.catalog.myCourseProgress, { programmeId }) as Prog | undefined;
  const next = useQuery(api.dashboard.continueLearning, {});
  const [picked, setPicked] = useState<number | null>(null);
  if (data === undefined) return <Skeleton className="h-80 w-full rounded-[2rem]" />;
  // Programmes with no courses yet stay hidden.
  if (data === null || data.courses.length === 0) return null;

  const isDone = (c: Doc<"courses">) => { const p = progress?.[c._id]; return !!p && p.total > 0 && p.done >= p.total; };
  const current = data.courses.find((c) => !isDone(c));
  const levels = [...new Set(data.courses.map((c) => c.level))].sort((a, b) => a - b);
  const shown = picked ?? current?.level ?? levels[0]!;
  const courses = data.courses.filter((c) => c.level === shown);
  const doneCount = data.courses.filter(isDone).length;
  const nextLevel = levels[levels.indexOf(shown) + 1];
  const resume = next && data.courses.some((c) => c._id === next.courseId) ? next : null;
  const resumeCourse = resume ? data.courses.find((c) => c._id === resume.courseId) : current;
  const resumeIndex = resumeCourse ? data.courses.filter((c) => c.level === resumeCourse.level).indexOf(resumeCourse) + 1 : 0;

  const pick = (level: number) => {
    setPicked(level);
    window.requestAnimationFrame(() => document.getElementById(`phase-${programmeId}`)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  };

  return (
    <section className="space-y-5 sm:space-y-7">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <h2 className="bento-display mr-auto text-[2.375rem] font-extrabold leading-[1.02] sm:text-6xl sm:leading-none">
          Learn.<br /><span className="text-[#7E748A] dark:text-muted-foreground">{/^the /i.test(data.programme.title) ? "" : "The "}{data.programme.title}.</span>
        </h2>
        <p className="max-w-sm text-sm text-muted-foreground sm:text-base">{data.programme.description}</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-[1.125rem] lg:grid-cols-4">
        {resumeCourse && (
          <Link to={`/learn/${resumeCourse._id}`} className="relative col-span-2 flex min-h-[15rem] flex-col overflow-hidden rounded-[1.625rem] bg-[#5B2A86] p-5 text-white sm:min-h-[19.875rem] sm:rounded-[2rem] sm:p-7 lg:row-span-2">
            <svg viewBox="0 0 400 400" aria-hidden="true" className="pointer-events-none absolute -right-36 -top-36 size-[19rem] sm:-bottom-36 sm:-right-28 sm:top-auto sm:size-[25rem]">
              <circle cx="200" cy="200" r="190" fill="none" stroke="#FFFFFF" strokeOpacity=".08" strokeWidth="40" />
              <circle cx="200" cy="200" r="120" fill="none" stroke="#8BE3AB" strokeOpacity=".35" strokeWidth="30" />
              <circle cx="200" cy="200" r="60" fill="#8BE3AB" fillOpacity=".25" />
            </svg>
            <span className="relative text-sm font-semibold opacity-80">{doneCount === 0 && !progress?.[resumeCourse._id]?.done ? "Start here" : "Continue where you stopped"}</span>
            <span className="bento-display relative mt-3 max-w-md text-[1.75rem] font-bold leading-[1.06] sm:text-[2.5rem]">{resumeCourse.title}</span>
            <span className="relative mt-2.5 max-w-md text-sm opacity-80 sm:text-base">
              {levelName(resumeCourse.level)}, course {resumeIndex}.{resume ? ` Next lesson: ${resume.lessonTitle}` : ""}
            </span>
            <span className="relative mt-auto flex flex-wrap items-center gap-3.5 pt-6">
              <span className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-[#5B2A86] sm:h-[3.375rem]"><Play className="size-4" fill="currentColor" aria-hidden="true" /> Continue</span>
              {progress && <span className="text-sm opacity-85">{doneCount} of {data.courses.length} courses done</span>}
            </span>
          </Link>
        )}

        {levels.map((level, i) => {
          const list = data.courses.filter((c) => c.level === level);
          const done = list.filter(isDone).length;
          const on = level === shown;
          const st = phase(level);
          return (
            <button
              key={level}
              type="button"
              onClick={() => pick(level)}
              aria-pressed={on}
              className={cn("flex min-h-[7.375rem] cursor-pointer flex-col rounded-[1.375rem] p-4 text-left sm:min-h-[9.375rem] sm:rounded-[1.75rem] sm:px-6 sm:py-5", st.tile, on && `ring-[2.5px] ring-inset ${st.ring}`)}
            >
              <span className="flex items-center justify-between gap-2 text-xs font-semibold sm:text-[13px]">
                <span className="opacity-75">Phase {i + 1}</span>
                {on && <span className={cn("hidden rounded-full px-2.5 py-0.5 sm:inline", st.chip)}>Showing</span>}
              </span>
              <span className="bento-display mt-1 text-2xl font-extrabold sm:mt-2 sm:text-[1.875rem]">{levelName(level)}</span>
              <span className="hidden text-[13px] opacity-80 sm:block">{levelTagline(level)}</span>
              <span className="mt-auto pt-2 text-[13px] font-semibold sm:text-sm">{done === list.length && list.length > 0 ? <span className="inline-flex items-center gap-1"><Check className="size-4" aria-hidden="true" /> All {list.length} done</span> : `${done} of ${list.length} courses`}</span>
            </button>
          );
        })}
      </div>

      <div id={`phase-${programmeId}`} className="scroll-mt-24 space-y-3.5 pt-2 sm:space-y-4">
        <div className="flex flex-wrap items-baseline gap-x-3.5 gap-y-1">
          <h2 className="bento-display text-[1.625rem] font-bold sm:text-[2rem]">{levelName(shown)}</h2>
          <span className="text-[13px] text-muted-foreground sm:text-[15px]">{levelBlurb(shown)}.</span>
        </div>
        <div className="grid gap-2.5 md:grid-cols-2 md:gap-4">
          {courses.map((c, i) => {
            const p = progress?.[c._id];
            const done = isDone(c);
            const here = c._id === current?._id;
            const started = !!p && p.done > 0;
            const pct = p && p.total ? Math.round((p.done / p.total) * 100) : 0;
            return (
              <Link
                key={c._id}
                to={`/learn/${c._id}`}
                className={cn(
                  "group flex gap-3.5 rounded-3xl bg-card p-[1.125rem] ring-1 ring-inset ring-border transition-shadow hover:shadow-md sm:gap-4 sm:rounded-[1.75rem] sm:p-6",
                  here && "ring-[2.5px] ring-[#5B2A86] dark:ring-primary",
                )}
              >
                <span className={cn(
                  "flex size-[2.125rem] shrink-0 items-center justify-center rounded-full text-sm font-bold sm:size-[2.625rem]",
                  done ? "bg-[#DFF5E7] text-[#123D26]" : here ? "bg-[#5B2A86] text-white" : "bg-[#F6F2FA] text-[#5B2A86] dark:bg-muted dark:text-foreground",
                )}>
                  {done ? <Check className="size-4" aria-label="Completed" /> : i + 1}
                </span>
                <span className="min-w-0 flex-1">
                  {here && <span className="mb-1.5 inline-block rounded-full bg-[#EDE3F7] px-2.5 py-0.5 text-[11px] font-semibold text-[#5B2A86] sm:text-xs">You're here</span>}
                  <span className="bento-display block text-lg font-bold leading-tight group-hover:text-primary sm:text-[1.3125rem]">{c.title}</span>
                  {c.outcome && <span className="mt-1.5 block text-sm text-muted-foreground sm:text-[15px]">{toYou(c.outcome)}</span>}
                  {started && !done ? (
                    <span className="mt-3 flex items-center gap-2.5 sm:mt-3.5">
                      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#EEEAF2] dark:bg-muted"><span className="block h-full rounded-full bg-[#5B2A86] dark:bg-primary" style={{ width: `${pct}%` }} /></span>
                      <span className="text-xs tabular-nums text-muted-foreground sm:text-[13px]">{p.done} of {p.total} lessons</span>
                    </span>
                  ) : p && p.total > 0 ? (
                    <span className="mt-2.5 block text-xs text-muted-foreground sm:mt-3 sm:text-[13px]">{done ? "Finished" : `${p.total} lessons`}</span>
                  ) : null}
                </span>
              </Link>
            );
          })}
        </div>
        {nextLevel !== undefined && (
          <button type="button" onClick={() => pick(nextLevel)} className={cn("flex w-full cursor-pointer items-center justify-between rounded-[1.375rem] px-[1.125rem] py-4 text-left sm:rounded-[1.75rem] sm:px-7 sm:py-[1.375rem]", phase(nextLevel).tile)}>
            <span>
              <span className="block text-xs font-semibold opacity-75 sm:text-[13px]">Next phase</span>
              <span className="bento-display block text-lg font-bold sm:text-[1.375rem]">{levelName(nextLevel)}: {levelTagline(nextLevel)}</span>
            </span>
            <span className={cn("flex size-[2.375rem] items-center justify-center rounded-full sm:size-11", phase(nextLevel).button)}><ArrowRight className="size-4" aria-hidden="true" /></span>
          </button>
        )}
      </div>
    </section>
  );
}
