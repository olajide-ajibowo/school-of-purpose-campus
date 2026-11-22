import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { BookOpen, Check, Compass, Flag, Lock, Rocket, Sprout, type LucideIcon } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";
import { levelBlurb, levelName, levelTagline } from "@/lib/levels.ts";

const GOLD = "var(--accent)";
const PHASE: Record<number, { icon: LucideIcon; color: string }> = {
  100: { icon: Sprout, color: "var(--chart-1)" },
  200: { icon: Compass, color: "var(--chart-5)" },
  300: { icon: BookOpen, color: "var(--chart-3)" },
  400: { icon: Rocket, color: "var(--chart-2)" },
};

export default function LearnPage() {
  const { isStaff } = useViewer();
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  const programmes = useQuery(api.academics.catalog.listProgrammes, {});

  if (enrolments === undefined || programmes === undefined) return <Skeleton className="h-60 w-full rounded-3xl" />;
  const ids = isStaff
    ? programmes.map((p) => p._id)
    : [...new Set(enrolments.filter((e) => e.enrolment.status !== "withdrawn").map((e) => e.enrolment.programmeId))];

  if (ids.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><Lock /></EmptyMedia>
          <EmptyTitle>Your journey starts at the Admissions Gate</EmptyTitle>
          <EmptyDescription>Join a cohort to open the path through Awaken, Discover, Become and Deploy.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent><Button asChild><Link to="/admissions">Go to Admissions</Link></Button></EmptyContent>
      </Empty>
    );
  }
  return <div className="space-y-14">{ids.map((id) => <Journey key={id} programmeId={id} />)}</div>;
}

type Course = Doc<"courses">;
type Prog = Record<string, { done: number; total: number }>;

function Stop({ course, index, state, progress, color, side }: { course: Course; index: number; state: "done" | "here" | "ahead"; progress?: { done: number; total: number }; color: string; side: "left" | "right" }) {
  const still = useReducedMotion();
  const pct = progress && progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  const card = (
    <Link
      to={`/learn/${course._id}`}
      className={cn(
        "group block rounded-3xl border bg-card p-5 shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        state === "here" && "shadow-md",
      )}
      style={state === "here" ? { borderColor: color, boxShadow: `0 0 0 1px ${color}, 0 10px 30px -12px ${color}` } : undefined}
    >
      {state === "here" && <p className="mb-1 text-xs font-semibold" style={{ color }}>You are here</p>}
      <p className="font-serif text-lg font-semibold leading-snug group-hover:underline group-hover:decoration-1 group-hover:underline-offset-4">{course.title}</p>
      <p className="mt-1 text-sm text-muted-foreground">{course.outcome}</p>
      {progress && progress.total > 0 && (
        <div className="mt-3 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: state === "done" ? GOLD : color }} /></div>
          <span className="text-xs tabular-nums text-muted-foreground">{progress.done}/{progress.total}</span>
        </div>
      )}
    </Link>
  );
  const marker = (
    <span className="relative flex size-11 items-center justify-center">
      {state === "here" && !still && <span className="absolute inset-0 animate-ping rounded-full opacity-30" style={{ backgroundColor: color }} />}
      <span
        className="relative flex size-11 items-center justify-center rounded-full border-4 font-serif text-sm font-semibold shadow-sm"
        style={
          state === "done" ? { backgroundColor: GOLD, borderColor: GOLD, color: "var(--accent-foreground)" }
            : state === "here" ? { backgroundColor: color, borderColor: "var(--background)", color: "#fff", boxShadow: `0 0 0 3px ${color}` }
              : { backgroundColor: "var(--background)", borderColor: `color-mix(in oklab, ${color} 45%, transparent)`, color }
        }
      >
        {state === "done" ? <Check className="size-5" aria-label="Completed" /> : index + 1}
      </span>
    </span>
  );
  return (
    <li className="relative grid grid-cols-[2.75rem_1fr] items-center gap-4 md:grid-cols-[1fr_2.75rem_1fr] md:gap-6">
      <div className={cn("hidden md:block", side === "left" ? "" : "invisible")}>{side === "left" && card}</div>
      <div className="z-10 row-start-1 md:col-start-2">{marker}</div>
      <div className="md:col-start-3">{side === "right" ? card : <div className="md:hidden">{card}</div>}</div>
    </li>
  );
}

function Journey({ programmeId }: { programmeId: Id<"programmes"> }) {
  const data = useQuery(api.academics.catalog.getProgramme, { programmeId });
  const progress = useQuery(api.academics.catalog.myCourseProgress, { programmeId }) as Prog | undefined;
  if (data === undefined) return <Skeleton className="h-60 w-full rounded-3xl" />;
  if (data === null) return null;

  const isDone = (c: Course) => { const p = progress?.[c._id]; return !!p && p.total > 0 && p.done >= p.total; };
  const here = data.courses.find((c) => !isDone(c))?._id;
  const levels = [...new Set(data.courses.map((c) => c.level))];
  const totalDone = data.courses.filter(isDone).length;
  let n = 0;

  return (
    <section className="space-y-8">
      <header className="relative overflow-hidden rounded-3xl bg-[linear-gradient(150deg,var(--sidebar),var(--primary))] p-6 text-white shadow-lg sm:p-8">
        <Flag className="pointer-events-none absolute -right-6 -top-4 size-44 rotate-12 text-white/5" aria-hidden="true" />
        <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">{data.programme.title}</h1>
        <p className="mt-2 max-w-2xl text-white/80">{data.programme.description}</p>
        <div className="mt-5 grid grid-cols-4 gap-2" aria-label="Progress through the four phases">
          {levels.map((lv) => {
            const cs = data.courses.filter((c) => c.level === lv);
            const d = cs.filter(isDone).length;
            const { color } = PHASE[lv] ?? PHASE[100];
            return (
              <a key={lv} href={`#phase-${lv}`} className="group rounded-xl p-1 hover:bg-white/5">
                <div className="h-1.5 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full" style={{ width: `${cs.length ? (d / cs.length) * 100 : 0}%`, background: `linear-gradient(90deg, ${color}, ${GOLD})` }} /></div>
                <p className="mt-1.5 text-sm font-medium">{levelName(lv)}</p>
                <p className="text-xs text-white/60">{d} of {cs.length}</p>
              </a>
            );
          })}
        </div>
        <p className="mt-3 text-sm text-accent">{totalDone} of {data.courses.length} courses complete</p>
      </header>

      <div className="relative">
        {/* The trail. */}
        <div aria-hidden="true" className="absolute bottom-0 left-[1.375rem] top-0 w-1 -translate-x-1/2 rounded-full md:left-1/2" style={{ background: `repeating-linear-gradient(to bottom, color-mix(in oklab, var(--foreground) 18%, transparent) 0 10px, transparent 10px 18px)` }} />
        {levels.map((lv) => {
          const { icon: Icon, color } = PHASE[lv] ?? PHASE[100];
          const cs = data.courses.filter((c) => c.level === lv);
          return (
            <div key={lv} id={`phase-${lv}`} className="relative scroll-mt-24 pb-10">
              <div className="relative z-10 mb-6 flex items-center gap-4 md:justify-center">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl text-white shadow-lg md:hidden" style={{ backgroundColor: color }}><Icon className="size-5" aria-hidden="true" /></span>
                <div className="rounded-3xl px-5 py-3 text-white shadow-lg md:text-center" style={{ background: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color} 55%, var(--sidebar)))` }}>
                  <p className="flex items-center gap-2 font-serif text-2xl font-semibold md:justify-center"><Icon className="hidden size-5 md:block" aria-hidden="true" /> {levelName(lv)}</p>
                  <p className="text-sm text-white/85">{levelTagline(lv)}. {levelBlurb(lv)}</p>
                </div>
              </div>
              <ol className="space-y-5">
                {cs.map((c, i) => {
                  const side = n++ % 2 === 0 ? "left" : "right";
                  const state = isDone(c) ? "done" : c._id === here ? "here" : "ahead";
                  return <Stop key={c._id} course={c} index={i} state={state} progress={progress?.[c._id]} color={color} side={side} />;
                })}
              </ol>
            </div>
          );
        })}
        <div className="relative z-10 flex items-center gap-4 md:justify-center">
          <span className="flex size-11 items-center justify-center rounded-full shadow-lg" style={{ backgroundColor: GOLD }}><Flag className="size-5 text-accent-foreground" aria-hidden="true" /></span>
          <p className="font-serif text-lg font-semibold">Graduation, with your Prophetic Blueprint</p>
        </div>
      </div>
    </section>
  );
}
