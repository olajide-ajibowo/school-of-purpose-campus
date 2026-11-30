import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { motion, useReducedMotion } from "motion/react";
import { ArrowRight, BookOpen, CalendarDays, Check, ClipboardCheck, Compass, Rocket, Sprout, Sparkles, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { FunctionReturnType } from "convex/server";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { LEVELS, levelName, levelTagline } from "@/lib/levels.ts";
import { cn } from "@/lib/utils.ts";
import { STANDING } from "./_lib/standing.ts";

type Entry = NonNullable<FunctionReturnType<typeof api.progress.overview.mine>>[number];

const PHASE_ICON: Record<number, LucideIcon> = { 100: Sprout, 200: Compass, 300: BookOpen, 400: Rocket };

// A circular gauge. `light` draws it for a dark banner.
function Ring({ pct, size = 120, stroke = 10, light, children }: { pct: number | null; size?: number; stroke?: number; light?: boolean; children?: React.ReactNode }) {
  const reduce = useReducedMotion();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const value = Math.max(0, Math.min(100, pct ?? 0));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} className="size-full -rotate-90" aria-hidden="true">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className={light ? "stroke-white/15" : "stroke-muted"} />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          className={light ? "stroke-accent" : "stroke-primary"} strokeDasharray={c}
          initial={{ strokeDashoffset: c }} animate={{ strokeDashoffset: c * (1 - value / 100) }}
          transition={{ duration: reduce ? 0 : 1.1, ease: "easeOut" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

function Gauge({ label, pct, line }: { label: string; pct: number | null; line: string }) {
  return (
    <div className="flex items-center gap-4 rounded-3xl border bg-card p-4 shadow-sm">
      <Ring pct={pct} size={76} stroke={8}>
        <span className="text-lg font-semibold">{pct === null ? "–" : `${pct}%`}</span>
      </Ring>
      <div className="min-w-0">
        <p className="font-semibold">{label}</p>
        <p className="text-sm text-muted-foreground">{line}</p>
      </div>
    </div>
  );
}

function Journey({ e }: { e: Entry }) {
  return (
    <section className="space-y-4" aria-labelledby="journey-title">
      <h2 id="journey-title" className="font-serif text-2xl font-semibold">Your journey</h2>
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {LEVELS.map((lv, i) => {
          const rows = e.courses.rows.filter((c) => c.level === lv);
          if (rows.length === 0) return null;
          const done = rows.filter((c) => c.complete).length;
          const units = rows.reduce((n, c) => n + c.total, 0);
          const unitsDone = rows.reduce((n, c) => n + c.done, 0);
          const pct = units ? Math.round((unitsDone / units) * 100) : 0;
          const finished = done === rows.length;
          const Icon = PHASE_ICON[lv] ?? Sparkles;
          return (
            <div key={lv} className={cn("flex flex-col rounded-3xl border p-5 shadow-sm", finished ? "border-accent bg-accent/15" : "bg-card")}>
              <div className="flex items-center gap-3">
                <span className={cn("flex size-11 items-center justify-center rounded-2xl", finished ? "bg-accent text-accent-foreground" : "bg-primary/10 text-primary")}><Icon className="size-5" /></span>
                <div className="min-w-0">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Phase {i + 1}</p>
                  <p className="font-serif text-xl font-semibold leading-tight">{levelName(lv)}</p>
                </div>
                <span className="ml-auto text-sm font-semibold">{pct}%</span>
              </div>
              <p className="mt-1 text-xs text-muted-foreground">{levelTagline(lv)}</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted">
                <div className="h-full rounded-full bg-primary transition-[width] duration-700" style={{ width: `${pct}%` }} />
              </div>
              <ul className="mt-4 space-y-1">
                {rows.map((c) => (
                  <li key={c.courseId}>
                    <Link to={`/learn/${c.courseId}`} className="group flex items-center gap-2.5 rounded-xl px-2 py-1.5 text-sm hover:bg-muted">
                      <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-full border-2", c.complete ? "border-primary bg-primary text-primary-foreground" : c.done > 0 ? "border-primary" : "border-muted-foreground/30")}>
                        {c.complete && <Check className="size-3" strokeWidth={3} />}
                      </span>
                      <span className={cn("min-w-0 flex-1 truncate", c.complete && "text-muted-foreground")}>{c.title}</span>
                      <span className="shrink-0 text-xs text-muted-foreground">{c.done}/{c.total}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function NextSteps({ e }: { e: Entry }) {
  const steps = [
    e.next.course && { to: `/learn/${e.next.course._id}`, icon: BookOpen, title: "Continue your course", detail: e.next.course.title },
    e.next.session && {
      to: `/classes/${e.next.session._id}`, icon: CalendarDays, title: "Next live class",
      detail: `${e.next.session.title} · ${new Date(e.next.session.startsAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}`,
    },
    e.next.exam && { to: "/assessments", icon: ClipboardCheck, title: "Waiting for you", detail: e.next.exam.title },
  ].filter((s): s is { to: string; icon: LucideIcon; title: string; detail: string } => Boolean(s));
  if (steps.length === 0) return null;
  return (
    <section className="space-y-3" aria-label="What to do next">
      <h2 className="font-serif text-2xl font-semibold">Up next</h2>
      <div className="grid gap-3 sm:grid-cols-3">
        {steps.map((s, i) => (
          <Link key={s.title} to={s.to} className={cn("group flex flex-col gap-3 rounded-3xl p-5 shadow-sm transition-transform hover:-translate-y-0.5", i === 0 ? "brand-surface bg-primary text-primary-foreground" : "border bg-card")}>
            <span className={cn("flex size-10 items-center justify-center rounded-2xl", i === 0 ? "bg-white/15" : "bg-primary/10 text-primary")}><s.icon className="size-5" /></span>
            <span>
              <span className="block font-semibold">{s.title}</span>
              <span className={cn("line-clamp-2 text-sm", i === 0 ? "opacity-85" : "text-muted-foreground")}>{s.detail}</span>
            </span>
            <ArrowRight className="mt-auto size-4 transition-transform group-hover:translate-x-1" />
          </Link>
        ))}
      </div>
    </section>
  );
}

function Programme({ e }: { e: Entry }) {
  const look = STANDING[e.standing.status];
  const completed = e.status === "completed";
  return (
    <div className="space-y-8">
      <section className="brand-surface relative overflow-hidden rounded-[2rem] bg-[linear-gradient(150deg,var(--sidebar),var(--primary)_70%)] p-6 text-sidebar-foreground shadow-xl sm:p-8">
        <div aria-hidden className="absolute -right-16 -top-16 size-56 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
          <Ring pct={e.lessons.pct} size={140} stroke={12} light>
            <span className="font-serif text-4xl font-semibold">{e.lessons.pct}%</span>
            <span className="text-xs opacity-80">complete</span>
          </Ring>
          <div className="min-w-0 space-y-2">
            <p className="text-sm opacity-80">{e.cohortName}</p>
            <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">{e.programmeTitle}</h1>
            <p className="text-sm opacity-85">{e.lessons.done} of {e.lessons.total} lessons · {e.courses.done} of {e.courses.total} courses finished</p>
            <span className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold", completed ? "bg-accent text-accent-foreground" : e.standing.status === "on_track" ? "bg-accent text-accent-foreground" : "bg-white/15")}>
              {completed ? <><Check className="size-4" /> Completed</> : <><look.icon className="size-4" /> {look.label}</>}
            </span>
          </div>
        </div>
        {!completed && e.lessons.expectedPct > 0 && (
          <p className="relative mt-5 rounded-2xl bg-white/10 px-4 py-3 text-sm">
            {e.lessons.pct >= e.lessons.expectedPct
              ? `You're ahead of the class timetable, which expects ${e.lessons.expectedPct}% by now. Keep going.`
              : `The class timetable expects ${e.lessons.expectedPct}% by now. A few lessons this week will catch you up.`}
          </p>
        )}
      </section>

      {!completed && e.standing.reasons.length > 0 && (
        <div className="rounded-3xl border border-chart-4/40 bg-chart-4/10 p-5">
          <p className="font-semibold">Where to focus this week</p>
          <ul className="mt-2 space-y-1 text-sm text-muted-foreground">{e.standing.reasons.map((r) => <li key={r} className="flex gap-2"><span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-chart-4" />{r}</li>)}</ul>
        </div>
      )}

      <NextSteps e={e} />

      <section className="grid gap-3 sm:grid-cols-3" aria-label="Scores">
        <Gauge label="Lessons" pct={e.lessons.pct} line={`${e.lessons.done} of ${e.lessons.total} done`} />
        <Gauge label="Attendance" pct={e.attendance.pct} line={e.attendance.counted ? `${e.attendance.attended} of ${e.attendance.counted} classes` : "No classes held yet"} />
        <Gauge label="Exam average" pct={e.exams.avg} line={e.exams.taken ? `${e.exams.passed} of ${e.exams.taken} passed` : "No exams marked yet"} />
      </section>

      <Journey e={e} />
    </div>
  );
}

export default function ProgressPage() {
  const data = useQuery(api.progress.overview.mine, {});
  const [pick, setPick] = useState<string | null>(null);

  if (data === undefined) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-56 rounded-[2rem]" />
        <div className="grid gap-3 sm:grid-cols-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-3xl" />)}</div>
        <Skeleton className="h-72 rounded-3xl" />
      </div>
    );
  }
  if (data === null || data.length === 0) {
    return (
      <Empty className="rounded-3xl border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon"><TrendingUp /></EmptyMedia>
          <EmptyTitle>No progress to show yet</EmptyTitle>
          <EmptyDescription>Once you are enrolled in a cohort, your lessons, attendance and exam scores appear here.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent><Button asChild size="sm"><Link to="/admissions">Explore programmes</Link></Button></EmptyContent>
      </Empty>
    );
  }

  // One programme at a time; the current one first.
  const ordered = [...data].sort((a, b) => Number(a.status === "completed") - Number(b.status === "completed"));
  const current = ordered.find((e) => e.enrolmentId === pick) ?? ordered[0];
  return (
    <div className="space-y-6">
      {ordered.length > 1 && (
        <nav className="flex gap-1 overflow-x-auto rounded-2xl border bg-card p-1" aria-label="Programme">
          {ordered.map((e) => (
            <button
              key={e.enrolmentId} type="button" aria-pressed={e.enrolmentId === current.enrolmentId} onClick={() => setPick(e.enrolmentId)}
              className={cn("flex-1 cursor-pointer whitespace-nowrap rounded-xl px-4 py-2 text-sm font-medium transition-colors", e.enrolmentId === current.enrolmentId ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:bg-muted")}
            >
              {e.programmeTitle} <span className="opacity-70">· {e.cohortName}</span>
            </button>
          ))}
        </nav>
      )}
      <Programme e={current} />
    </div>
  );
}
