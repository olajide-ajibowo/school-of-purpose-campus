import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { motion } from "motion/react";
import { ArrowRight, Bell, CalendarDays, ClipboardCheck, MessageSquareQuote, PlayCircle, Shield, Sparkles } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { levelName } from "@/lib/levels.ts";
import GradesCard from "./_components/grades-card.tsx";
import StreakCard from "./_components/streak-card.tsx";
import JourneyCard from "./_components/journey-cards.tsx";
import Panel from "./_components/panel.tsx";
import InterviewCard from "./_components/interview-card.tsx";

const greeting = () => {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
};

// The one thing to do next: resume the next lesson, with overall programme progress underneath.
function Hero({ name }: { name?: string }) {
  const next = useQuery(api.dashboard.continueLearning, {});
  const pace = useQuery(api.journey.pace.pace, {});
  const pct = pace && pace.total ? Math.round((pace.done / pace.total) * 100) : 0;
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="relative overflow-hidden rounded-3xl bg-sidebar p-6 text-sidebar-foreground shadow-lg sm:p-8"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-sidebar-primary/25 blur-3xl" />
      <div className="relative grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
        <div className="space-y-4">
          <div>
            <p className="text-sm text-sidebar-foreground/70">{greeting()}</p>
            <h1 className="text-3xl font-semibold text-balance sm:text-4xl">{name ? name.split(" ")[0] : "Welcome"}</h1>
          </div>
          {next === undefined ? (
            <Skeleton className="h-16 w-full max-w-md bg-sidebar-accent" />
          ) : next ? (
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-sidebar-primary">Up next</p>
              <p className="font-serif text-xl font-semibold">{next.lessonTitle}</p>
              <p className="text-sm text-sidebar-foreground/70">{levelName(next.level)} · {next.courseTitle}</p>
            </div>
          ) : (
            <p className="max-w-md text-sm text-sidebar-foreground/80">Nothing to resume yet. Join a cohort to begin your programme.</p>
          )}
          {pace && (
            <div className="max-w-md space-y-1.5">
              <div className="flex justify-between text-xs text-sidebar-foreground/70">
                <span>{pace.done} of {pace.total} lessons</span>
                <span>{pct}%</span>
              </div>
              <Progress value={pct} className="h-2 bg-sidebar-accent [&>[data-slot=progress-indicator]]:bg-sidebar-primary" />
            </div>
          )}
        </div>
        {next ? (
          <Button asChild size="lg" className="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90">
            <Link to={`/learn/${next.courseId}`}><PlayCircle className="size-5" /> Continue learning</Link>
          </Button>
        ) : next === null ? (
          <Button asChild size="lg" className="bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90">
            <Link to="/admissions">Go to Admissions</Link>
          </Button>
        ) : null}
      </div>
    </motion.section>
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

type Item = { key: string; icon: typeof Bell; title: string; detail: string; to?: string };

// Classes, pending work and announcements merged into one list, so empty sections take no space.
function ComingUp() {
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const pending = useQuery(api.dashboard.pendingWork, {});
  const news = useQuery(api.announcements.list, {});
  if (schedule === undefined || pending === undefined || news === undefined) return <Skeleton className="h-48 w-full rounded-2xl" />;
  const items: Item[] = [
    ...schedule.slice(0, 3).map((s) => ({
      key: s._id,
      icon: CalendarDays,
      title: s.title,
      detail: `Live class · ${new Date(s.startsAt).toLocaleString([], { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`,
      to: `/classes/${s._id}`,
    })),
    ...pending.slice(0, 3).map((r) => ({ key: r.assessmentId, icon: ClipboardCheck, title: r.title, detail: `To do · ${r.courseTitle}`, to: `/learn/${r.courseId}` })),
    ...news.slice(0, 2).map((a) => ({ key: a._id, icon: Bell, title: a.title, detail: a.body })),
  ];
  return (
    <Panel title="Coming up" icon={CalendarDays} action={{ label: "Classes", to: "/classes" }}>
      {items.length === 0 ? (
        <p className="text-sm text-muted-foreground">No classes, work or announcements right now.</p>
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
  return (
    <Link to="/bowo" className="group flex items-center gap-4 rounded-2xl border bg-gradient-to-r from-secondary to-card p-5 shadow-sm hover:border-primary/40">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Sparkles className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-semibold">Talk with BOWO AI</span>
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
      <Hero name={viewer?.name ?? viewer?.displayName} />
      {isStaff && <StaffStrip />}
      <InterviewCard />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-5">
          <ComingUp />
          <JourneyCard />
        </div>
        <div className="min-w-0 space-y-5">
          <StreakCard />
          <GradesCard />
          <Feedback />
          <BowoCard />
        </div>
      </div>
    </div>
  );
}
