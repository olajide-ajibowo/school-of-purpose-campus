import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { motion } from "motion/react";
import { ArrowRight, CalendarDays, ClipboardCheck, Flag, MessageSquareQuote, PlayCircle, Shield, Sparkles, Video } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { levelName } from "@/lib/levels.ts";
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
    <div className="relative size-36 shrink-0">
      <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
        <circle cx="60" cy="60" r={r} fill="none" stroke="rgb(255 255 255 / 0.12)" strokeWidth="10" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="url(#ring)" strokeWidth="10" strokeLinecap="round" strokeDasharray={`${(pct / 100) * c} ${c}`} />
        <defs><linearGradient id="ring"><stop offset="0" stopColor="var(--accent)" /><stop offset="1" stopColor="var(--chart-2)" /></linearGradient></defs>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-serif text-3xl font-semibold">{pct}%</span>
        <span className="text-xs text-white/70">of the journey</span>
      </div>
    </div>
  );
}

// One clear next step: a live class first, then unfinished work, then the next lesson.
function Hero({ name }: { name?: string }) {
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
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="brand-surface relative overflow-hidden rounded-3xl bg-[linear-gradient(140deg,var(--sidebar),var(--primary))] p-6 text-white shadow-lg sm:p-8"
    >
      <div className="pointer-events-none absolute -right-10 -top-16 size-64 rounded-full bg-accent/20 blur-3xl" />
      <div className="relative flex flex-col gap-6 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1 space-y-4">
          <p className="text-white/70">{greeting()}, <span className="font-serif text-2xl font-semibold text-white sm:text-3xl">{name ? name.split(" ")[0] : "friend"}</span></p>
          {loading ? <Skeleton className="h-20 w-full max-w-md bg-white/10" /> : step ? (
            <div className="space-y-3">
              <div>
                <p className="text-sm text-accent">{step.kicker}</p>
                <p className="font-serif text-2xl font-semibold leading-snug sm:text-3xl">{step.title}</p>
                <p className="text-sm text-white/70">{step.sub}</p>
              </div>
              <Button asChild size="lg" className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90">
                <Link to={step.to}><step.icon className="size-5" /> {step.cta}</Link>
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <p className="max-w-md text-white/80">Your journey starts at the Admissions Gate. Join a cohort to begin.</p>
              <Button asChild size="lg" className="rounded-full bg-accent text-accent-foreground hover:bg-accent/90"><Link to="/admissions">Go to Admissions</Link></Button>
            </div>
          )}
        </div>
        {pace && <div className="self-center"><Ring pct={pct} /><p className="mt-1 text-center text-xs text-white/60">{pace.done} of {pace.total} lessons</p></div>}
      </div>
    </motion.section>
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
    <Link to={`/square/tribes/${tribe._id}`} className="group block overflow-hidden rounded-3xl border bg-card shadow-sm">
      <div className="flex items-center gap-3 px-5 py-3 text-white" style={{ background: `linear-gradient(120deg, ${color}, color-mix(in oklab, ${color} 55%, black))` }}>
        <Icon className="size-5" aria-hidden="true" />
        <p className="font-serif font-semibold">{tribe.name}</p>
        <ArrowRight className="ml-auto size-4 transition-transform group-hover:translate-x-0.5" />
      </div>
      <div className="space-y-3 p-5">
        {week ? (
          <>
            <p className="text-sm" style={{ color }}>This week's challenge</p>
            <p className="font-serif text-lg font-semibold leading-snug">{week.challenge.title}</p>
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
    <Link to="/admin" className="group flex flex-wrap items-center gap-x-6 gap-y-2 rounded-2xl border bg-card/90 px-5 py-3 shadow-sm hover:border-primary/40">
      <span className="flex items-center gap-2 text-sm font-semibold"><Shield className="size-4 text-primary" /> Staff</span>
      {stats.map((x) => (
        <span key={x.label} className="text-sm"><span className="font-semibold">{x.value}</span> <span className="text-muted-foreground">{x.label}</span></span>
      ))}
      <span className="ml-auto flex items-center gap-1 text-sm font-medium text-primary">Staff portal <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" /></span>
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
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-secondary text-secondary-foreground"><Icon className="size-4" /></span>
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
    <Link to="/bowo" className="group flex items-center gap-4 rounded-2xl border bg-gradient-to-r from-secondary to-card p-5 shadow-sm hover:border-primary/40">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Sparkles className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-2 text-sm font-semibold">Talk with BOWO AI{bowo && !bowo.ready && <span className="rounded-full bg-accent/30 px-2 py-0.5 text-[11px] font-semibold text-accent-foreground">Coming soon</span>}</span>
        <span className="block text-xs text-muted-foreground">A companion that asks questions to help you explore your purpose.</span>
      </span>
      <ArrowRight className="size-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}

export default function DashboardPage() {
  const { viewer, isStaff } = useViewer();
  return (
    <div className="mx-auto w-full min-w-0 max-w-5xl space-y-5">
      <Hero name={viewer?.displayName ?? viewer?.name} />
      {isStaff && <StaffStrip />}
      <InterviewCard />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 md:grid-cols-[minmax(0,1.2fr)_minmax(0,1fr)]">
        <TribeWeek />
        <StreakCard />
      </div>
      <NoticeBoard />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <ComingUp />
          <JourneyCard />
        </div>
        <div className="min-w-0 space-y-5">
          <GradesCard />
          <Feedback />
          <BowoCard />
        </div>
      </div>
    </div>
  );
}
