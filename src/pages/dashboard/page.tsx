import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { motion } from "motion/react";
import { useMemo } from "react";
import { ConvexError } from "convex/values";
import { format } from "date-fns";
import { toast } from "sonner";
import { ArrowRight, ArrowUpRight, ClipboardCheck, MessageSquareQuote, Play, PlayCircle, Sparkles, Video } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { levelName } from "@/lib/levels.ts";
import { cn } from "@/lib/utils.ts";
import { summarize } from "./_lib/streaks.ts";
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

// The big purple tile: one clear next step, a live class first, then unfinished work, then the next lesson.
function Hero() {
  const next = useQuery(api.dashboard.continueLearning, {});
  const pace = useQuery(api.journey.pace.pace, {});
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const pending = useQuery(api.dashboard.pendingWork, {});
  const now = Date.now();
  const live = schedule?.find((c) => { const t = new Date(c.startsAt).getTime(); return now >= t - 15 * 60_000 && now <= t + c.durationMin * 60_000; });
  const todo = pending?.[0];
  const step = live
    ? { kicker: "Happening now", title: live.title, sub: `Live class with ${live.lecturerName}`, cta: "Join class", to: `/classes/${live._id}`, icon: Video }
    : todo
      ? { kicker: "Waiting for you", title: todo.title, sub: todo.courseTitle, cta: "Finish it", to: `/learn/${todo.courseId}`, icon: ClipboardCheck }
      : next
        ? { kicker: `Up next in ${levelName(next.level)}`, title: next.lessonTitle, sub: next.courseTitle, cta: "Continue", to: `/learn/${next.courseId}`, icon: Play }
        : null;
  const loading = next === undefined || schedule === undefined || pending === undefined;
  if (loading) return <Skeleton className="col-span-2 min-h-[19rem] rounded-[2rem] lg:row-span-2" />;
  const target = step?.to ?? "/admissions";
  const Icon = step?.icon ?? ArrowRight;
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="col-span-2 lg:row-span-2"
    >
      <Link to={target} className="relative flex h-full min-h-[19rem] flex-col overflow-hidden rounded-[2rem] bg-[#5B2A86] p-6 text-white sm:p-8">
        <svg viewBox="0 0 400 400" aria-hidden="true" className="pointer-events-none absolute -bottom-32 -right-28 size-[22rem] sm:-bottom-28 sm:-right-24 sm:size-[26rem]">
          <circle cx="200" cy="200" r="190" fill="none" stroke="#FFFFFF" strokeOpacity=".08" strokeWidth="40" />
          <circle cx="200" cy="200" r="120" fill="none" stroke="#8BE3AB" strokeOpacity=".35" strokeWidth="30" />
          <circle cx="200" cy="200" r="60" fill="#8BE3AB" fillOpacity=".25" />
        </svg>
        <span className="relative text-sm font-semibold text-white/80">{step ? step.kicker : "Welcome"}</span>
        <span className="bento-display relative mt-3 max-w-md text-[2rem] font-bold leading-[1.05] sm:text-[2.75rem]">{step ? step.title : "Begin your journey"}</span>
        <span className="relative mt-3 max-w-md text-[15px] text-white/80 sm:text-[17px]">{step ? step.sub : "Your journey starts at the Admissions Gate. Join a cohort to begin."}</span>
        <span className="relative mt-auto flex flex-wrap items-center gap-4 pt-7">
          <span className="inline-flex h-12 items-center gap-2 rounded-full bg-white px-6 font-semibold text-[#5B2A86] sm:h-[3.375rem]"><Icon className="size-4" fill={Icon === Play ? "currentColor" : "none"} aria-hidden="true" /> {step ? step.cta : "Go to Admissions"}</span>
          {pace && pace.total > 0 && <span className="text-sm text-white/85">{pace.done} of {pace.total} lessons</span>}
        </span>
      </Link>
    </motion.div>
  );
}

const tile = "relative flex min-h-[11.25rem] flex-col overflow-hidden rounded-[1.625rem] p-5 sm:rounded-[2rem] sm:p-7";
const big = "bento-display mt-2 text-[3.125rem] font-extrabold leading-none sm:text-[4rem]";

// Mint tile: the next live class.
function NextClassTile() {
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  if (schedule === undefined) return <Skeleton className="min-h-[11.25rem] rounded-[2rem]" />;
  const c = schedule[0];
  if (!c) {
    return (
      <Link to="/classes" className={`${tile} bg-[#DFF5E7] text-[#123D26]`}>
        <span className="text-sm font-semibold opacity-80">Next class</span>
        <span className="bento-display mt-3 text-2xl font-bold leading-tight">None booked yet</span>
        <span className="mt-auto pt-3 text-sm opacity-80">See all classes</span>
      </Link>
    );
  }
  const d = new Date(c.startsAt);
  return (
    <Link to={`/classes/${c._id}`} className={`${tile} bg-[#DFF5E7] text-[#123D26]`}>
      <span className="text-sm font-semibold opacity-80">Next class</span>
      <span className={big}>{d.getDate()}</span>
      <span className="text-sm font-semibold sm:text-[15px]">{format(d, "EEE, MMM, h:mm a")}</span>
      <span className="mt-auto line-clamp-2 pt-3 text-[13px] opacity-80 sm:text-sm">{c.title}</span>
    </Link>
  );
}

// Peach tile: this week's active days and the weekly goal.
function WeekTile() {
  const data = useQuery(api.progress.streaks.myActivity, {});
  const setGoal = useMutation(api.progress.streaks.setWeeklyGoal);
  const summary = useMemo(() => (data ? summarize(data.events) : null), [data]);
  if (data === undefined) return <Skeleton className="min-h-[11.25rem] rounded-[2rem]" />;
  if (data === null || summary === null) return null;
  const changeGoal = async (value: string) => {
    try {
      await setGoal({ goal: Number(value) });
      toast.success("Weekly goal updated");
    } catch (error) {
      toast.error(error instanceof ConvexError ? (error.data as { message: string }).message : "Could not update goal");
    }
  };
  return (
    <section className={`${tile} bg-[#FFF1D6] text-[#4D3405]`}>
      <span className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold opacity-80">This week</span>
        <Select value={String(data.weeklyGoal)} onValueChange={changeGoal}>
          <SelectTrigger className="h-7 w-auto cursor-pointer gap-1 border-[#4D3405]/20 bg-transparent px-2 text-xs text-[#4D3405]" aria-label="Weekly goal">
            <span className="opacity-75">Goal</span> <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {Array.from({ length: 7 }, (_, i) => i + 1).map((n) => (
              <SelectItem key={n} value={String(n)} className="cursor-pointer">{n} {n === 1 ? "day" : "days"}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </span>
      <span className="mt-2 flex items-baseline gap-1.5">
        <span className="bento-display text-[3.125rem] font-extrabold leading-none sm:text-[4rem]">{summary.activeDaysThisWeek}</span>
        <span className="text-sm font-semibold sm:text-[15px]">/ {data.weeklyGoal} days</span>
      </span>
      <ol className="mt-auto flex gap-1 pt-3 sm:gap-1.5" aria-label="This week">
        {summary.weekDays.map((d) => (
          <li
            key={d.key}
            title={d.key}
            aria-label={`${d.key}: ${d.active ? "active" : "no activity"}`}
            className={cn(
              "h-5 flex-1 rounded-md sm:h-[1.875rem] sm:rounded-[0.5625rem]",
              d.active ? "bg-[#4D3405]" : d.isFuture ? "border-[1.5px] border-dashed border-[#4D3405]/30" : "bg-[#4D3405]/10",
              d.isToday && !d.active && "border-2 border-solid border-[#4D3405] bg-transparent",
            )}
          />
        ))}
      </ol>
    </section>
  );
}

// Lilac tile: overall grade.
function GradesTile() {
  const g = useQuery(api.grades.student.myGrades, {});
  if (g === undefined) return <Skeleton className="min-h-[11.25rem] rounded-[2rem]" />;
  const graded = g ? g.courses.filter((c) => c.total !== null).length : 0;
  return (
    <Link to="/results" className={`${tile} bg-[#EDE3F7] text-[#2E1147]`}>
      <span className="text-sm font-semibold opacity-80">Grades</span>
      <span className={big}>{graded > 0 && g?.cgpa != null ? g.cgpa.toFixed(2) : "-"}</span>
      <span className="text-sm font-semibold sm:text-[15px]">of 4.00</span>
      <span className="mt-auto pt-3 text-[13px] opacity-80 sm:text-sm">{g && g.courses.length > 0 ? `${graded} of ${g.courses.length} courses graded` : "Your first grade shows here"}</span>
    </Link>
  );
}

// White tile: the student's first tribe and this week's challenge.
function TribeWeek() {
  const overview = useQuery(api.square.tribes.overview, {});
  const tribe = overview?.tribes.find((t) => t.joined);
  const week = useQuery(api.square.tribes.week, tribe ? { tribeId: tribe._id } : "skip");
  if (overview === undefined) return <Skeleton className="col-span-2 min-h-[11.25rem] rounded-[2rem]" />;
  if (!tribe) {
    return (
      <Link to="/square?tab=tribes" className={`${tile} col-span-2 bg-card ring-1 ring-inset ring-border`}>
        <span className="text-sm font-semibold text-[#C2387F]">Tribes</span>
        <span className="bento-display mt-3 text-[1.5625rem] font-bold leading-tight sm:text-[2.125rem]">Find your tribe.</span>
        <span className="mt-auto pt-4 text-sm text-muted-foreground">Meet the people who share your Prophetic Blueprint, and take on a challenge together each week.</span>
      </Link>
    );
  }
  const { color } = tribeStyle(tribe.sphere);
  const pct = week && week.memberCount ? Math.round((week.doneCount / week.memberCount) * 100) : 0;
  return (
    <Link to={`/square/tribes/${tribe._id}`} className={`${tile} col-span-2 bg-card ring-1 ring-inset ring-border`}>
      <span className="text-sm font-semibold" style={{ color }}>Your tribe: {tribe.name}</span>
      {week ? (
        <>
          <span className="bento-display mt-3 text-[1.5625rem] font-bold leading-tight sm:text-[2.125rem]">{week.challenge.title}</span>
          <span className="mt-auto flex items-center gap-3 pt-4 text-sm text-muted-foreground">
            <span className="h-2 flex-1 overflow-hidden rounded-full" style={{ background: `color-mix(in oklab, ${color} 16%, transparent)` }}><span className="block h-full rounded-full" style={{ width: `${pct}%`, background: color }} /></span>
            {week.iDone ? "You've done it. " : ""}{week.doneCount} of {week.memberCount} done
          </span>
        </>
      ) : <Skeleton className="mt-3 h-16" />}
    </Link>
  );
}

// A quiet line for staff with the counts that need attention.
function StaffLine() {
  const s = useQuery(api.dashboard.staffSummary, {});
  if (s === undefined) return null;
  return (
    <p className="text-sm text-muted-foreground">
      Staff: {s.pendingGrading} to grade, {s.openCohorts} open {s.openCohorts === 1 ? "cohort" : "cohorts"}{s.isAdmin ? `, ${s.enrolments} enrolments` : ""}.{" "}
      <Link to="/admin" className="font-semibold text-primary hover:underline">Staff portal</Link>
    </p>
  );
}

// Lecturer feedback only shows once there is some, to keep the page calm.
function Feedback() {
  const rows = useQuery(api.dashboard.recentFeedback, {});
  if (!rows || rows.length === 0) return null;
  return (
    <Panel title="Lecturer feedback" icon={MessageSquareQuote} action={{ label: "Results", to: "/results" }} className="col-span-2 rounded-[2rem] border-0 shadow-none ring-1 ring-inset ring-border sm:p-7">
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
    <Link to="/bowo" className={`${tile} col-span-2 min-h-0 flex-row items-center gap-4 bg-[linear-gradient(120deg,#E3D4F5,#CFF0DC)] text-[#17121C] sm:gap-5`}>
      <span className="flex size-[3.125rem] shrink-0 items-center justify-center rounded-2xl bg-[#5B2A86] sm:size-[3.875rem] sm:rounded-[1.25rem]"><Sparkles className="size-6 text-[#8BE3AB] sm:size-7" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="bento-display flex flex-wrap items-center gap-2 text-[1.3125rem] font-bold sm:text-[1.75rem]">Ask BOWO AI{bowo && !bowo.ready && <span className="rounded-full bg-white/70 px-2 py-0.5 font-sans text-[11px] font-semibold tracking-normal">Coming soon</span>}</span>
        <span className="block text-[13px] opacity-80 sm:text-[15px]">Questions that help you find your purpose.</span>
      </span>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#17121C] text-white sm:size-12"><ArrowUpRight className="size-5" aria-hidden="true" /></span>
    </Link>
  );
}

// Points students who find the campus hard to use to the full video tour in the Help Centre.
function VideoTourCard() {
  return (
    <Link to="/help#campus-tour" className={`${tile} col-span-2 min-h-0 flex-row items-center gap-4 bg-[#FFF1D6] text-[#4D3405] sm:gap-5`}>
      <span className="flex size-[3.125rem] shrink-0 items-center justify-center rounded-2xl bg-[#4D3405] sm:size-[3.875rem] sm:rounded-[1.25rem]"><PlayCircle className="size-6 text-[#FFD27A] sm:size-7" aria-hidden="true" /></span>
      <span className="min-w-0 flex-1">
        <span className="bento-display block text-[1.3125rem] font-bold sm:text-[1.75rem]">Video tour</span>
        <span className="block text-[13px] opacity-80 sm:text-[15px]">Finding the website hard to use? Watch the step-by-step video tour.</span>
      </span>
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#4D3405] text-white sm:size-12"><ArrowUpRight className="size-5" aria-hidden="true" /></span>
    </Link>
  );
}

export default function DashboardPage() {
  const { viewer, isStaff } = useViewer();
  const first = (viewer?.displayName ?? viewer?.name)?.split(" ")[0] ?? "friend";
  const today = new Date().toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" });
  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-5 sm:space-y-7">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <h1 className="bento-display mr-auto text-[2.375rem] font-extrabold leading-[1.02] sm:text-6xl sm:leading-none">
          {greeting()}, {first}.<br /><span className="text-[#7E748A] dark:text-muted-foreground">Let's keep going.</span>
        </h1>
        <p className="text-sm text-muted-foreground sm:text-base">{today}</p>
      </div>
      <div className="grid grid-flow-row-dense grid-cols-2 gap-3 sm:gap-[1.125rem] lg:grid-cols-4">
        <Hero />
        <NextClassTile />
        <InterviewCard />
        <WeekTile />
        <GradesTile />
        <TribeWeek />
        <div className="col-span-2 min-w-0"><NoticeBoard /></div>
        <JourneyCard />
        <BowoCard />
        <VideoTourCard />
        <Feedback />
      </div>
      {isStaff && <StaffLine />}
    </div>
  );
}
