import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { ArrowRight, BookOpen, Check, Compass, Lock, PlayCircle, Rocket, Sprout, type LucideIcon } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";
import { levelBlurb, levelName, levelTagline } from "@/lib/levels.ts";

// The original phase bands and colours.
const STAGE_STYLE: Record<number, { icon: LucideIcon; band: string }> = {
  100: { icon: Sprout, band: "from-primary to-chart-3" },
  200: { icon: Compass, band: "from-chart-5 to-chart-2" },
  300: { icon: BookOpen, band: "from-chart-3 to-primary" },
  400: { icon: Rocket, band: "from-chart-2 to-primary" },
};

type Prog = Record<string, { done: number; total: number }>;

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
          <EmptyTitle>Enrol to start learning</EmptyTitle>
          <EmptyDescription>Join a cohort at the Admissions Gate to unlock your courses.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent><Button asChild><Link to="/admissions">Go to Admissions</Link></Button></EmptyContent>
      </Empty>
    );
  }
  return <div className="space-y-12">{ids.map((id) => <ProgrammeCourses key={id} programmeId={id} />)}</div>;
}

function CourseCard({ course, n, progress, current, i }: { course: Doc<"courses">; n: number; progress?: { done: number; total: number }; current: boolean; i: number }) {
  const still = useReducedMotion();
  const pct = progress && progress.total ? Math.round((progress.done / progress.total) * 100) : 0;
  const done = !!progress && progress.total > 0 && progress.done >= progress.total;
  return (
    <motion.div
      initial={still ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      transition={{ delay: (i % 4) * 0.05, duration: 0.35 }}
    >
      <Link
        to={`/learn/${course._id}`}
        className={cn(
          "group flex h-full gap-4 rounded-2xl border bg-card/90 p-5 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.25)] backdrop-blur-xl transition-[transform,box-shadow,border-color] duration-200 hover:-translate-y-0.5 hover:border-primary/50 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
          current && "border-primary ring-1 ring-primary",
        )}
      >
        <span className={cn(
          "flex size-10 shrink-0 items-center justify-center rounded-full font-serif text-sm font-semibold",
          done ? "bg-accent text-accent-foreground" : current ? "bg-primary text-primary-foreground" : "bg-secondary text-primary",
        )}>
          {done ? <Check className="size-5" aria-label="Completed" /> : n}
        </span>
        <span className="min-w-0 flex-1">
          {current && <span className="mb-1 inline-flex items-center gap-1 rounded-full bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary"><PlayCircle className="size-3.5" aria-hidden="true" /> Continue here</span>}
          <span className="block font-semibold leading-snug group-hover:text-primary">{course.title}</span>
          <span className="mt-1 block text-sm text-muted-foreground">{course.outcome}</span>
          {progress && progress.total > 0 && (
            <span className="mt-3 flex items-center gap-2">
              <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-muted">
                <span className={cn("block h-full rounded-full", done ? "bg-accent" : "bg-primary")} style={{ width: `${pct}%` }} />
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">{progress.done} of {progress.total} lessons</span>
            </span>
          )}
        </span>
        <ArrowRight className="size-4 shrink-0 self-center text-primary transition-transform group-hover:translate-x-1" aria-hidden="true" />
      </Link>
    </motion.div>
  );
}

function ProgrammeCourses({ programmeId }: { programmeId: Id<"programmes"> }) {
  const data = useQuery(api.academics.catalog.getProgramme, { programmeId });
  const progress = useQuery(api.academics.catalog.myCourseProgress, { programmeId }) as Prog | undefined;
  if (data === undefined) return <Skeleton className="h-40 w-full rounded-3xl" />;
  if (data === null) return null;

  const isDone = (c: Doc<"courses">) => { const p = progress?.[c._id]; return !!p && p.total > 0 && p.done >= p.total; };
  const currentId = progress ? data.courses.find((c) => !isDone(c))?._id : undefined;
  const levels = [...new Set(data.courses.map((c) => c.level))];
  const doneCount = data.courses.filter(isDone).length;

  return (
    <section className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="max-w-2xl">
          <h1 className="font-serif text-4xl font-semibold tracking-tight">{data.programme.title}</h1>
          <p className="text-muted-foreground">{data.programme.description}</p>
        </div>
        {progress && <p className="rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">{doneCount} of {data.courses.length} courses complete</p>}
      </div>
      {levels.map((level) => {
        const style = STAGE_STYLE[level] ?? STAGE_STYLE[100]!;
        const StageIcon = style.icon;
        const courses = data.courses.filter((c) => c.level === level);
        const phaseDone = courses.filter(isDone).length;
        return (
          <div key={level} className="space-y-3">
            <div className={cn("brand-surface relative flex items-center gap-4 overflow-hidden rounded-2xl bg-gradient-to-r p-5 text-white shadow-lg", style.band)}>
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(160deg,rgb(255_255_255/0.18),transparent_50%)]" />
              <div className="relative flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                <StageIcon className="size-6" aria-hidden="true" />
              </div>
              <div className="relative min-w-0 flex-1">
                <h2 className="font-serif text-2xl font-semibold">{levelName(level)}</h2>
                <p className="text-sm text-white/90"><span className="font-medium">{levelTagline(level)}.</span> {levelBlurb(level)}</p>
              </div>
              <div className="relative hidden shrink-0 text-right sm:block">
                <span className="block font-serif text-4xl font-semibold leading-none text-white/40">{String(Math.floor(level / 100)).padStart(2, "0")}</span>
                {progress && <span className="text-xs text-white/85">{phaseDone} of {courses.length} done</span>}
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {courses.map((c, i) => <CourseCard key={c._id} course={c} n={i + 1} i={i} progress={progress?.[c._id]} current={c._id === currentId} />)}
            </div>
          </div>
        );
      })}
    </section>
  );
}
