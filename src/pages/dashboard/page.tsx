import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { motion } from "motion/react";
import { ArrowRight, CalendarDays, ClipboardCheck, Flag, MessageSquareQuote, PlayCircle, Shield, Sparkles, Video } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { LEVELS, levelName } from "@/lib/levels.ts";
import GradesCard from "./_components/grades-card.tsx";
import StreakCard from "./_components/streak-card.tsx";
import JourneyCard from "./_components/journey-cards.tsx";
import Panel from "./_components/panel.tsx";
import InterviewCard from "./_components/interview-card.tsx";
import NoticeBoard from "./_components/notice-board.tsx";
import { tribeStyle } from "../square/_lib/tribe-style.ts";

const lagosHour = () => (new Date().getUTCHours() + 1) % 24;
const greeting = () => {
  const h = lagosHour();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

function Ring({ pct }: { pct: number }) {
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative size-32 shrink-0">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r="58" className="fill-card" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--muted)" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="var(--success, oklch(0.68 0.16 150))" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${Math.max(pct, 1) / 100 * c} ${c}`} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-serif text-3xl font-semibold text-primary">{pct}%</span>
        <span className="text-xs text-muted-foreground">of the journey</span>
      </div>
    </div>
  );
}

// One clear next step: a live class first, then unfinished work, then the next lesson.
function Hero() {
  const next = useQuery(api.dashboard.continueLearning, {});
  const pace = useQuery(api.journey.pace.pace, {});
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const pending = useQuery(api.dashboard.pendingWork, {});
  const pct = pace && pace.total ? Math.round((pace.done / pace.total) * 100) : 0;
  const now = Date.now();
  const live = schedule?.find((c) => { const t = new Date(c.startsAt).getTime(); return now >= t - 15 * 60_000 && now <= t + c.durationMin * 60_000; });
  const todo = pending?.[0];
  const step = live
    ? { kicker: "Happening now", title: live.title, sub: `Live class with ${live.lecturerName}`, cta: "Join class", to: `/classes/${live._id}`, icon: Video }
    : todo
      ? { kicker: "Waiting for you", title: todo.title, sub: todo.courseTitle, cta: "Finish it", to: `/learn/${todo.courseId}`, icon: ClipboardCheck }
      : next
        ? { kicker: "Your next step", title: next.lessonTitle, sub: `${levelName(next.level)}, ${next.courseTitle}`, cta: "Continue learning", to: `/learn/${next.courseId}`, icon: PlayCircle }
        : null;
  const loading = next === undefined || schedule === undefined || pending === undefined;
  const currentLevel = next?.level ?? 100;
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="space-y-7 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-col gap-6 md:flex-row md:items-center">
        <div className="min-w-0 flex-1 space-y-3">
          {loading ? <Skeleton className="h-24 w-full max-w-md" /> : step ? (
            <>
              <p className="text-sm font-semibold text-emerald-700 dark:text-accent">{step.kicker}</p>
              <p className="font-serif text-3xl font-semibold leading-tight text-primary sm:text-4xl">{step.title}</p>
              <p className="text-muted-foreground">{step.sub}</p>
              <Button asChild size="lg" className="mt-2 h-12 rounded-full px-6 text-base">
                <Link to={step.to}><step.icon className="size-5" /> {step.cta}</Link>
              </Button>
            </>
          ) : (
            <>
              <p className="font-serif text-3xl font-semibold leading-tight text-primary">Begin your journey</p>
              <p className="max-w-md text-muted-foreground">Your journey starts at the Admissions Gate. Join a cohort to begin.</p>
              <Button asChild size="lg" className="mt-2 h-12 rounded-full px-6 text-base"><Link to="/admissions">Go to Admissions</Link></Button>
            </>
          )}
        </div>
        {pace && (
          <div className="relative flex h-48 shrink-0 items-center justify-center gap-5 overflow-hidden rounded-3xl bg-secondary/70 px-8 md:w-[22rem]">
            <svg viewBox="0 0 380 200" preserveAspectRatio="xMidYMax slice" className="pointer-events-none absolute inset-0 size-full" aria-hidden="true">
              <circle cx="190" cy="230" r="200" fill="none" stroke="var(--primary)" strokeOpacity="0.08" strokeWidth="28" />
              <circle cx="190" cy="230" r="150" fill="none" stroke="var(--accent)" strokeOpacity="0.25" strokeWidth="22" />
              <circle cx="190" cy="230" r="104" fill="none" stroke="var(--primary)" strokeOpacity="0.07" strokeWidth="16" />
            </svg>
            <div className="relative"><Ring pct={pct} /></div>
            <p className="relative text-sm leading-snug text-muted-foreground"><span className="font-serif text-2xl font-semibold text-primary">{pace.done}</span> of {pace.total}<br />lessons done</p>
          </div>
        )}
      </div>
      {step && (
        <ol className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="Your progress through the four phases">
          {LEVELS.map((lv, i) => {
            const here = lv === currentLevel;
            const past = lv < currentLevel;
            return (
              <li key={lv} className="space-y-2">
                <div className="h-2 overflow-hidden rounded-full bg-muted">
                  <div className="h-full rounded-full bg-emerald-500" style={{ width: past ? "100%" : here ? `${Math.max(6, Math.min(100, pct * 4 - i * 100))}%` : "0%" }} />
                </div>
                <p className="text-xs sm:text-sm">
                  <span className={here ? "font-semibold text-primary" : "text-muted-foreground"}><span className="hidden sm:inline">{i + 1}. </span>{levelName(lv)}</span>
                  {here && <span className="hidden text-muted-foreground sm:inline"> You are here</span>}
                </p>
              </li>
            );
          })}
        </ol>
      )}
    </motion.section>
  );
}

// The next live class, as a date block.
function NextClass() {
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  if (schedule === undefined) return <Skeleton className="h-44 rounded-3xl" />;
  const c = schedule[0];
  if (!c) return null;
  const d = new Date(c.startsAt);
  return (
    <Panel title="Next live class" action={{ label: "All classes", to: "/classes" }}>
      <Link to={`/classes/${c._id}`} className="flex items-center gap-4 hover:opacity-90">
        <span className="flex w-[4.5rem] shrink-0 flex-col items-center rounded-2xl bg-secondary py-2.5 text-primary">
          <span className="text-xs font-bold uppercase">{d.toLocaleDateString([], { weekday: "short" })}</span>
          <span className="font-serif text-3xl font-semibold leading-none">{d.getDate()}</span>
          <span className="text-xs">{d.toLocaleDateString([], { month: "short" })}</span>
        </span>
        <span className="min-w-0">
          <span className="block font-serif text-lg font-semibold leading-snug">{c.title}</span>
          <span className="block text-sm text-muted-foreground">{d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}{c.lecturerName ? ` with ${c.lecturerName}` : ""}</span>
        </span>
      </Link>
    </Panel>
  );
}

// The student's first tribe: this week's challenge and their circle.
function TribeWeek() {
  const overview = useQuery(api.square.tribes.overview, {});
  const tribe = overview?.tribes.find((t) => t.joined);
  const week = useQuery(api.square.tribes.week, tribe ? { tribeId: tribe._id } : "skip");
  const circle = useQuery(api.square.tribes.myCircle, tribe ? { tribeId: tribe._id } : "skip");
  if (overview === undefined) return <Skeleton className="h-44 rounded-3xl" />;
  if (!tribe) {
    return (
      <Link to="/square?tab=tribes" className="brand-surface group flex h-full flex-col justify-between gap-3 rounded-3xl bg-[linear-gradient(160deg,var(--sidebar),var(--primary))] p-5 text-white shadow-sm">
        <Flag className="size-6 text-accent" aria-hidden="true" />
        <div>
          <p className="font-serif text-xl font-semibold">Find your tribe</p>
          <p className="text-sm text-white/75">Meet the people who share your Prophetic Blueprint, and take on a challenge together each week.</p>
        </div>
        <span className="flex items-center gap-1 text-sm font-medium text-accent">Choose a tribe <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
      </Link>
    );
  }
  const { color, icon: Icon } = tribeStyle(tribe.sphere);
  const pct = week && week.memberCount ? Math.round((week.doneCount / week.memberCount) * 100) : 0;
  const checked = circle ? circle.members.filter((m) => m.checkIn).length : 0;
  return (
    <Link to={`/square/tribes/${tribe._id}`} className="group block h-full space-y-4 rounded-3xl border bg-card p-6 shadow-sm hover:border-primary/40">
      <div className="flex items-center gap-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl" style={{ background: `color-mix(in oklab, ${color} 14%, transparent)`, color }}><Icon className="size-5" aria-hidden="true" /></span>
        <span className="min-w-0">
          <span className="block text-xs font-semibold" style={{ color }}>Your tribe</span>
          <span className="block font-serif text-lg font-semibold leading-snug">{tribe.name}</span>
        </span>
        <ArrowRight className="ml-auto size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
      </div>
      <div className="space-y-3 rounded-2xl p-4" style={{ background: `color-mix(in oklab, ${color} 6%, transparent)` }}>
        {week ? (
          <>
            <p className="text-sm" style={{ color }}>This week's challenge</p>
            <p className="font-serif text-xl font-semibold leading-snug">{week.challenge.title}</p>
            <div className="h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, var(--accent))` }} /></div>
            <p className="text-xs text-muted-foreground">{week.iDone ? "You've done it. " : ""}{week.doneCount} of {week.memberCount} done{circle ? ` · your circle: ${checked} of ${circle.members.length} checked in` : ""}</p>
          </>
        ) : <Skeleton className="h-20" />}
      </div>
    </Link>
  );
}

// A slim strip for staff with the counts that need attention.
function StaffStrip() {
  const s = useQuery(api.dashboard.staffSummary, {});
  if (s === undefined) return <Skeleton className="h-14 w-full rounded-2xl" />;
  const stats = [
    { label: "to grade", value: s.pendingGrading },
    { label: "open cohorts", value: s.openCohorts },
    ...(s.isAdmin ? [{ label: "enrolments", value: s.enrolments }] : []),
  ];
  return (
    <Link to="/admin" className="group flex flex-wrap items-center gap-x-4 gap-y-1 rounded-2xl border bg-card px-4 py-2.5 shadow-sm hover:border-primary/40">
      <span className="flex items-center gap-2 text-sm font-semibold"><Shield className="size-4 text-primary" /> Staff</span>
      {stats.map((x) => (
        <span key={x.label} className="text-sm"><span className="font-semibold">{x.value}</span> <span className="text-muted-foreground">{x.label}</span></span>
      ))}
      <span className="flex items-center gap-1 text-sm font-medium text-primary">Staff portal <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
    </Link>
  );
}

type Item = { key: string; icon: typeof CalendarDays; title: string; detail: string; to?: string };

// Classes, pending work and announcements merged into one list, so empty sections take no space.
function ComingUp() {
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const pending = useQuery(api.dashboard.pendingWork, {});
  if (schedule === undefined || pending === undefined) return <Skeleton className="h-48 w-full rounded-2xl" />;
  const items: Item[] = [
    ...schedule.slice(0, 3).map((s) => ({
      key: s._id,
      icon: CalendarDays,
      title: s.title,
      detail: `Live class · ${new Date(s.startsAt).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`,
      to: `/classes/${s._id}`,
    })),
    ...pending.slice(0, 3).map((r) => ({ key: r.assessmentId, icon: ClipboardCheck, title: r.title, detail: `To do · ${r.courseTitle}`, to: `/learn/${r.courseId}` })),
  ];
  return (
    <Panel title="Coming up" icon={CalendarDays} action={{ label: "Classes", to: "/classes" }}>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No classes or work due right now. Enjoy the breather.</p>
      ) : (
        <ul className="divide-y">
          {items.map(({ key, icon: Icon, title, detail, to }) => {
            const body = (
              <>
                <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary"><Icon className="size-4" /></span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{detail}</span>
                </span>
              </>
            );
            return (
              <li key={key}>
                {to ? <Link to={to} className="flex items-center gap-3 py-2.5 hover:opacity-80">{body}</Link> : <div className="flex items-center gap-3 py-2.5">{body}</div>}
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

// Lecturer feedback only shows once there is some, to keep the page calm.
function Feedback() {
  const rows = useQuery(api.dashboard.recentFeedback, {});
  if (!rows || rows.length === 0) return null;
  return (
    <Panel title="Lecturer feedback" icon={MessageSquareQuote} action={{ label: "Results", to: "/results" }}>
      <ul className="space-y-3">
        {rows.slice(0, 3).map(({ submission, title }) => (
          <li key={submission._id} className="text-sm">
            <p className="font-medium">{title} <span className="text-muted-foreground">· {submission.score}%</span></p>
            {submission.feedback && <p className="line-clamp-2 text-muted-foreground">{submission.feedback}</p>}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function BowoCard() {
  const bowo = useQuery(api.bowo.availability.status, {});
  return (
    <Link to="/bowo" className="group flex flex-wrap items-center gap-4 rounded-3xl border border-accent/40 bg-secondary/70 p-5 shadow-sm hover:border-primary/40 sm:p-6">
      <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-primary text-accent"><Sparkles className="size-6" /></span>
      <span className="min-w-0 flex-1 basis-60">
        <span className="flex items-center gap-2 font-serif text-xl font-semibold">Talk with BOWO AI{bowo && !bowo.ready && <span className="rounded-full bg-accent/30 px-2 py-0.5 font-sans text-[11px] font-semibold text-accent-foreground">Coming soon</span>}</span>
        <span className="block text-sm text-muted-foreground">A companion that asks questions to help you explore your purpose.</span>
      </span>
      <span className="inline-flex h-11 items-center gap-2 rounded-full bg-primary px-5 text-sm font-semibold text-primary-foreground">Start a chat <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
    </Link>
  );
}

export default function DashboardPage() {
  const { viewer, isStaff } = useViewer();
  const first = (viewer?.displayName ?? viewer?.name)?.split(" ")[0] ?? "friend";
  const today = new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-6">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-3">
        <div className="mr-auto">
          <p className="text-sm text-muted-foreground">{today}</p>
          <h1 className="font-serif text-3xl font-semibold tracking-tight sm:text-4xl">{greeting()}, {first}</h1>
        </div>
        {isStaff && <StaffStrip />}
      </div>
      <Hero />
      <div className="flex flex-wrap gap-6 [&>*]:min-w-0 [&>*]:flex-[1_1_18rem]">
        <NextClass />
        <InterviewCard />
        <StreakCard />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 lg:grid-cols-2">
        <TribeWeek />
        <NoticeBoard />
      </div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 md:grid-cols-2 lg:grid-cols-3">
        <ComingUp />
        <div className="min-w-0 space-y-6">
          <GradesCard />
          <Feedback />
        </div>
        <JourneyCard />
      </div>
      <BowoCard />
    </div>
  );
}
