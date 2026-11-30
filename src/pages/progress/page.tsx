import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { motion } from "motion/react";
import { ArrowRight, BookOpen, CalendarCheck, CalendarDays, CheckCircle2, ClipboardCheck, GraduationCap, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { FunctionReturnType } from "convex/server";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { levelName } from "@/lib/levels.ts";
import { cn } from "@/lib/utils.ts";
import { STANDING } from "./_lib/standing.ts";

type Entry = NonNullable<FunctionReturnType<typeof api.progress.overview.mine>>[number];

const CARD = "rounded-2xl border border-foreground/10 bg-card/80 p-5 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.2)] backdrop-blur-xl";

function Stat({ icon: Icon, label, value, hint }: { icon: LucideIcon; label: string; value: string; hint: string }) {
  return (
    <div className={cn(CARD, "flex flex-col items-start gap-2 p-4 sm:flex-row sm:gap-3 sm:p-5")}>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground"><Icon className="size-5" aria-hidden="true" /></span>
      <div className="min-w-0">
        <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="font-serif text-2xl font-semibold leading-tight">{value}</p>
        <p className="text-xs text-muted-foreground">{hint}</p>
      </div>
    </div>
  );
}

function NextSteps({ e }: { e: Entry }) {
  const steps = [
    e.next.course && { to: `/learn/${e.next.course._id}`, icon: BookOpen, title: "Continue your course", detail: e.next.course.title },
    e.next.session && {
      to: `/classes/${e.next.session._id}`,
      icon: CalendarDays,
      title: "Next live class",
      detail: `${e.next.session.title} · ${new Date(e.next.session.startsAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`,
    },
    e.next.exam && { to: "/assessments", icon: ClipboardCheck, title: "Exam waiting for you", detail: e.next.exam.title },
  ].filter((s): s is { to: string; icon: LucideIcon; title: string; detail: string } => Boolean(s));

  return (
    <div className={cn(CARD, "space-y-3")}>
      <h3 className="font-semibold">Next steps</h3>
      {steps.length === 0 ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><CheckCircle2 className="size-4 text-primary" aria-hidden="true" /> You are up to date. Well done.</p>
      ) : (
        <ul className="space-y-2">
          {steps.map((s) => (
            <li key={s.title}>
              <Link to={s.to} className="group flex cursor-pointer items-center gap-3 rounded-xl border border-transparent p-2 transition-colors hover:border-border hover:bg-muted/60">
                <s.icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                <span className="min-w-0 flex-1">
                  <span className="block text-sm font-medium">{s.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{s.detail}</span>
                </span>
                <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProgrammeOverview({ e }: { e: Entry }) {
  const look = STANDING[e.standing.status];
  return (
    <section className="space-y-4" aria-labelledby={`p-${e.enrolmentId}`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{e.cohortName}</p>
          <h2 id={`p-${e.enrolmentId}`} className="text-2xl font-semibold">{e.programmeTitle}</h2>
        </div>
        {e.status === "completed" ? <Badge>Completed</Badge> : <Badge variant="secondary" className={look.badge}><look.icon className="size-3.5" aria-hidden="true" />{look.label}</Badge>}
      </div>

      {e.status !== "completed" && e.standing.reasons.length > 0 && (
        <div className="rounded-2xl border border-primary/20 bg-secondary/50 p-4 text-sm">
          <p className="font-medium">Where to focus</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-muted-foreground">{e.standing.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat icon={BookOpen} label="Lessons" value={`${e.lessons.pct}%`} hint={`${e.lessons.done} of ${e.lessons.total} done`} />
        <Stat icon={GraduationCap} label="Courses" value={`${e.courses.done} / ${e.courses.total}`} hint="Courses finished" />
        <Stat icon={CalendarCheck} label="Attendance" value={e.attendance.pct === null ? "-" : `${e.attendance.pct}%`} hint={e.attendance.counted ? `${e.attendance.attended} of ${e.attendance.counted} classes` : "No classes held yet"} />
        <Stat icon={TrendingUp} label="Exam average" value={e.exams.avg === null ? "-" : `${e.exams.avg}%`} hint={e.exams.taken ? `${e.exams.passed} of ${e.exams.taken} passed` : "No exams marked yet"} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
        <div className={cn(CARD, "space-y-4")}>
          <div className="space-y-1">
            <div className="flex justify-between text-sm"><span className="font-semibold">Programme pace</span><span className="text-muted-foreground">{e.lessons.pct}% done</span></div>
            <div className="relative">
              <Progress value={e.lessons.pct} aria-label={`${e.lessons.pct}% of lessons done`} />
              {e.status !== "completed" && e.lessons.expectedPct > 0 && (
                <div className="absolute -top-1 h-4 w-0.5 rounded bg-foreground/50" style={{ left: `${e.lessons.expectedPct}%` }} aria-hidden="true" />
              )}
            </div>
            {e.status !== "completed" && <p className="text-xs text-muted-foreground">The marker shows where the cohort timetable expects you to be ({e.lessons.expectedPct}%).</p>}
          </div>
          <ul className="space-y-3">
            {e.courses.rows.map((c) => (
              <li key={c.courseId}>
                <Link to={`/learn/${c.courseId}`} className="block cursor-pointer space-y-1 rounded-lg p-1 hover:bg-muted/60">
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="min-w-0 truncate">{c.title}</span>
                    <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                      {levelName(c.level)}
                      {c.complete ? <CheckCircle2 className="size-4 text-primary" aria-label="Finished" /> : <span>{c.done}/{c.total}</span>}
                    </span>
                  </div>
                  <Progress value={c.total ? Math.round((c.done / c.total) * 100) : 0} className="h-1.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <NextSteps e={e} />
      </div>
    </section>
  );
}

export default function ProgressPage() {
  const data = useQuery(api.progress.overview.mine, {});
  return (
    <div className="space-y-8">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
        className="brand-surface relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary via-chart-1 to-chart-3 p-6 text-primary-foreground shadow-xl sm:p-8"
      >
        <div className="absolute -right-10 -top-10 size-44 rounded-full bg-accent/40 blur-2xl" aria-hidden="true" />
        <p className="relative text-xs font-semibold uppercase tracking-[0.25em] text-accent">My progress</p>
        <h1 className="relative mt-1 text-3xl font-semibold tracking-tight sm:text-4xl">How you are doing</h1>
        <p className="relative mt-2 max-w-xl text-sm text-primary-foreground/85">Lessons, classes and exams in one place, with what to do next.</p>
      </motion.div>

      {data === undefined ? (
        <div className="space-y-4">
          <Skeleton className="h-8 w-1/3" />
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24" />)}</div>
          <Skeleton className="h-64" />
        </div>
      ) : data === null || data.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><TrendingUp /></EmptyMedia>
            <EmptyTitle>No progress to show yet</EmptyTitle>
            <EmptyDescription>Once you are enrolled in a cohort, your lessons, attendance and exam scores appear here.</EmptyDescription>
          </EmptyHeader>
          <EmptyContent><Button asChild size="sm"><Link to="/admissions">Explore programmes</Link></Button></EmptyContent>
        </Empty>
      ) : (
        data.map((e) => <ProgrammeOverview key={e.enrolmentId} e={e} />)
      )}
    </div>
  );
}
