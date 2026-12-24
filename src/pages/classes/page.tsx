import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { Check, ChevronLeft, ChevronRight, ClipboardCheck, Play } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { meetingProvider } from "@/convex/live/meetingLink.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { CalendarButton, JoinButton, classState } from "./_components/join.tsx";
import { readWatch } from "./_lib/watch.ts";

const TZ = "Africa/Lagos";
const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString("en-GB", { ...o, timeZone: TZ });
const dayNum = (iso: string) => fmt(iso, { day: "numeric" });
const shortWhen = (iso: string) => `${fmt(iso, { weekday: "short" })}, ${fmt(iso, { month: "long" })}, ${fmt(iso, { hour: "numeric", minute: "2-digit", hour12: true }).replace(":00", "").toUpperCase()}`;
const time = (iso: string) => fmt(iso, { hour: "numeric", minute: "2-digit", hour12: true }).toUpperCase();
// A Lagos calendar date as YYYY-MM-DD.
const lagosKey = (d: Date) => d.toLocaleDateString("en-CA", { timeZone: TZ });

const TONES = [
  "bg-[#DFF5E7] text-[#123D26]",
  "bg-[#FCE4F0] text-[#5A1638]",
  "bg-[#EDE3F7] text-[#2E1147]",
  "bg-[#FFF1D6] text-[#4D3405]",
];
const SHELF = [
  "bg-[linear-gradient(135deg,#6B36A0,#9B69D7_55%,#7FD8A3)]",
  "bg-[linear-gradient(135deg,#C2387F,#F2A7C9)]",
  "bg-[linear-gradient(135deg,#E9A23B,#FFE0A3)]",
];
const tile = "relative flex flex-col overflow-hidden rounded-[1.625rem] p-5 sm:rounded-[2rem] sm:p-7";

type Cls = { _id: string; title: string; startsAt: string; durationMin: number };

// Ticks every second, so the countdown moves.
function useClock(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), ms); return () => window.clearInterval(id); }, [ms]);
  return now;
}

function Countdown({ startsAt, live, compact }: { startsAt: string; live: boolean; compact?: boolean }) {
  const now = useClock(1000);
  const left = Math.max(0, new Date(startsAt).getTime() - now);
  const parts = [
    { n: Math.floor(left / 86_400_000), l: compact ? "days" : "days" },
    { n: Math.floor(left / 3_600_000) % 24, l: "hours" },
    { n: Math.floor(left / 60_000) % 60, l: compact ? "min" : "minutes" },
    { n: Math.floor(left / 1000) % 60, l: compact ? "sec" : "seconds" },
  ];
  if (live) {
    return compact ? (
      <span className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-red-600 py-3 font-semibold text-white"><span className="size-2 animate-pulse rounded-full bg-white" /> Live now</span>
    ) : (
      <section className={`${tile} hidden bg-red-600 text-white lg:flex`}>
        <span className="text-sm font-semibold opacity-90">Happening now</span>
        <span className="bento-display mt-4 flex items-center gap-3 text-5xl font-extrabold"><span className="size-4 animate-pulse rounded-full bg-white" /> Live now</span>
        <span className="mt-auto pt-4 text-sm opacity-90">Tap Join class to go in.</span>
      </section>
    );
  }
  if (compact) {
    return (
      <span className="mt-5 flex justify-around rounded-2xl bg-white/12 p-3 text-center" role="timer" aria-label="Time until the class starts">
        {parts.map((p) => <span key={p.l}><span className="bento-display block text-[1.625rem] font-extrabold">{String(p.n).padStart(2, "0")}</span><span className="text-[11px] opacity-85">{p.l}</span></span>)}
      </span>
    );
  }
  return (
    <section className={`${tile} hidden bg-[#DFF5E7] text-[#123D26] lg:flex`}>
      <span className="text-sm font-semibold opacity-80">Starts in</span>
      <span className="mt-4 grid grid-cols-2 gap-x-2.5 gap-y-4" role="timer" aria-label="Time until the class starts">
        {parts.map((p) => <span key={p.l}><span className="bento-display block text-[2.875rem] font-extrabold leading-none">{String(p.n).padStart(2, "0")}</span><span className="text-[13px] opacity-80">{p.l}</span></span>)}
      </span>
      <span className="mt-auto pt-4 text-sm opacity-80">When it's time, this turns red and says Live now.</span>
    </section>
  );
}

// Seven days, Monday first, with each class on its day. Starts on the week of the next class.
function WeekStrip({ classes, nextId }: { classes: Cls[]; nextId?: string }) {
  const anchorKey = lagosKey(classes[0] ? new Date(classes[0].startsAt) : new Date());
  const [offset, setOffset] = useState(0);
  const days = useMemo(() => {
    const noon = new Date(`${anchorKey}T12:00:00+01:00`);
    const dow = (noon.getUTCDay() + 6) % 7;
    const monday = new Date(noon.getTime() - dow * 86_400_000 + offset * 7 * 86_400_000);
    return Array.from({ length: 7 }, (_, i) => new Date(monday.getTime() + i * 86_400_000));
  }, [anchorKey, offset]);
  const byDay = (d: Date) => classes.filter((c) => lagosKey(new Date(c.startsAt)) === lagosKey(d));
  const today = lagosKey(new Date());
  return (
    <section className={`${tile} col-span-2 bg-card ring-1 ring-inset ring-border lg:col-span-4`} aria-labelledby="week-h">
      <div className="flex items-center gap-3">
        <h2 id="week-h" className="font-sans text-sm font-semibold text-muted-foreground">Week of {days[0].toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: TZ })}</h2>
        <span className="ml-auto flex gap-1.5">
          <button type="button" onClick={() => setOffset((o) => o - 1)} className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-[#F6F2FA] hover:bg-[#EDE3F7] dark:bg-muted" aria-label="Previous week"><ChevronLeft className="size-4" /></button>
          <button type="button" onClick={() => setOffset((o) => o + 1)} className="flex size-9 cursor-pointer items-center justify-center rounded-full bg-[#F6F2FA] hover:bg-[#EDE3F7] dark:bg-muted" aria-label="Next week"><ChevronRight className="size-4" /></button>
        </span>
      </div>
      <ol className="mt-4 grid grid-cols-7 gap-1.5 sm:gap-2.5">
        {days.map((d) => {
          const list = byDay(d);
          const first = list[0];
          const isNext = list.some((c) => c._id === nextId);
          const cls = isNext ? "bg-[#5B2A86] text-white" : first ? "bg-[#DFF5E7] text-[#123D26]" : "bg-[#F6F2FA] dark:bg-muted";
          const inner = (
            <>
              <span className={cn("text-[11px] sm:text-[13px]", first ? "opacity-85" : "text-muted-foreground")}>
                <span className="sm:hidden">{d.toLocaleDateString("en-GB", { weekday: "narrow", timeZone: TZ })}</span>
                <span className="hidden sm:inline">{d.toLocaleDateString("en-GB", { weekday: "short", timeZone: TZ })}</span>
              </span>
              <span className={cn("bento-display block text-[17px] font-bold sm:text-[26px]", lagosKey(d) === today && !first && "text-primary underline decoration-2 underline-offset-4")}>{d.toLocaleDateString("en-GB", { day: "numeric", timeZone: TZ })}</span>
              {first && <span className="mx-auto mt-1 block size-1.5 rounded-full bg-current sm:hidden" aria-hidden="true" />}
              {list.map((c) => (
                <span key={c._id} className="mt-2 hidden sm:block">
                  <span className="block text-xs font-semibold">{time(c.startsAt)}</span>
                  <span className="line-clamp-2 block text-xs leading-snug opacity-85">{c.title.replace(/^Module \d+:\s*/, "")}</span>
                </span>
              ))}
            </>
          );
          return (
            <li key={d.toISOString()} className="min-w-0">
              {first ? (
                <Link to={`/classes/${first._id}`} className={cn("block h-full rounded-2xl px-1 py-2 text-center sm:min-h-[7.5rem] sm:rounded-[1.25rem] sm:p-3.5 sm:text-left", cls)}>{inner}</Link>
              ) : (
                <span className={cn("block h-full rounded-2xl px-1 py-2 text-center sm:min-h-[7.5rem] sm:rounded-[1.25rem] sm:p-3.5 sm:text-left", cls)}>{inner}</span>
              )}
            </li>
          );
        })}
      </ol>
      {classes.length > 0 && (
        <p className="mt-3 text-[13px] text-muted-foreground sm:hidden">
          {days.flatMap((d) => byDay(d)).map((c) => `${fmt(c.startsAt, { weekday: "short" })} ${time(c.startsAt)}: ${c.title.replace(/^Module \d+:\s*/, "")}`).join(". ") || "No classes this week."}
        </p>
      )}
    </section>
  );
}

function Shelf() {
  const past = useQuery(api.live.sessions.myPast, {});
  if (past === undefined) return <Skeleton className="h-60 rounded-[2rem]" />;
  return (
    <section id="past" aria-labelledby="past-h" className="scroll-mt-24 space-y-3.5">
      <h2 id="past-h" className="bento-display text-2xl font-bold sm:text-3xl">Past classes and recordings</h2>
      {past.length === 0 ? (
        <p className="rounded-[2rem] bg-card p-6 text-sm text-muted-foreground ring-1 ring-inset ring-border">Classes you have had will show here as video cards, with their recordings once your lecturer adds them.</p>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 sm:gap-[1.125rem] lg:grid-cols-3">
          {past.map((s, i) => {
            const w = readWatch(s._id);
            const badge = !s.hasRecording
              ? { t: "Recording coming", c: "bg-secondary text-muted-foreground" }
              : w?.done
                ? { t: "Watched", c: "bg-[#DFF5E7] text-[#123D26]" }
                : w && w.pos > 30
                  ? { t: `Resume at ${Math.floor(w.pos / 60)} min`, c: "bg-[#FCE4F0] text-[#5A1638]" }
                  : { t: "New", c: "bg-[#FFF1D6] text-[#4D3405]" };
            return (
              <Link key={s._id} to={`/classes/${s._id}`} className="group flex overflow-hidden rounded-[1.625rem] bg-card ring-1 ring-inset ring-border sm:flex-col sm:rounded-[2rem]">
                <span className={cn("relative flex w-[7.5rem] shrink-0 items-center justify-center sm:h-[10.5rem] sm:w-auto", SHELF[i % SHELF.length], !s.hasRecording && "opacity-55 saturate-50")}>
                  <span className="flex size-10 items-center justify-center rounded-full bg-white transition-transform group-hover:scale-105 sm:size-[3.625rem]"><Play className="size-4 text-[#5B2A86] sm:size-5" fill="currentColor" aria-hidden="true" /></span>
                  <span className="absolute bottom-3 right-3.5 hidden rounded-full bg-[#17121C]/55 px-2.5 py-1 text-xs font-semibold text-white sm:block">{Math.round(s.durationMin / 60 * 10) / 10 >= 1 ? `${Math.round(s.durationMin / 6) / 10} h` : `${s.durationMin} min`}</span>
                  {w && !w.done && w.pos > 30 && <span className="absolute inset-x-0 bottom-0 h-1 bg-white/40"><span className="block h-full bg-white" style={{ width: `${Math.min(100, (w.pos / (s.durationMin * 60)) * 100)}%` }} /></span>}
                </span>
                <span className="min-w-0 px-4 py-3.5 sm:px-[1.375rem] sm:py-5">
                  <span className="flex flex-wrap gap-1.5">
                    <span className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold sm:text-xs", badge.c)}>{badge.t}</span>
                    {s.attended && <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-semibold sm:text-xs"><Check className="size-3" aria-hidden="true" /> Attended</span>}
                  </span>
                  <span className="bento-display mt-2 line-clamp-2 block text-base font-bold leading-tight sm:text-xl">{s.title}</span>
                  <span className="text-xs text-muted-foreground sm:text-sm">{fmt(s.startsAt, { weekday: "short", day: "numeric", month: "short" })}, {s.lecturerName}</span>
                </span>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function ClassesPage() {
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  const enrolled = (enrolments?.length ?? 0) > 0;
  // Re-check every 30 seconds so the Join button lights up on time.
  const now = useClock(30_000);
  const repCohorts = useQuery(api.live.register.myRepCohorts) ?? [];
  const upcoming = (schedule ?? []).filter((s) => classState(s, now) !== "ended");
  const next = upcoming[0];
  const later = upcoming.slice(1, 3);
  const state = next ? classState(next, now) : null;
  const live = state === "open" && now >= new Date(next!.startsAt).getTime();
  const isRep = next ? repCohorts.includes(next.cohortId) : false;

  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-5 sm:space-y-7">
      <div className="flex flex-wrap items-end gap-x-6 gap-y-2">
        <h1 className="bento-display mr-auto text-[2.375rem] font-extrabold leading-[1.02] sm:text-6xl sm:leading-none">
          Lecture Hall.<br /><span className="text-[#7E748A] dark:text-muted-foreground">Meet your lecturers live.</span>
        </h1>
        <p className="max-w-xs text-sm text-muted-foreground sm:text-base">Join live classes here, and watch the recording of any class you missed.</p>
      </div>

      {schedule === undefined ? <Skeleton className="h-80 rounded-[2rem]" /> : next ? (
        <div className="grid grid-cols-2 gap-3 sm:gap-[1.125rem] lg:grid-cols-4">
          <section aria-labelledby="next-class" className={`${tile} col-span-2 min-h-[20rem] bg-[#5B2A86] text-white lg:col-span-3`}>
            <svg viewBox="0 0 400 400" aria-hidden="true" className="pointer-events-none absolute -right-20 -top-28 size-[26rem]">
              <circle cx="200" cy="200" r="190" fill="none" stroke="#FFFFFF" strokeOpacity=".07" strokeWidth="40" />
              <circle cx="200" cy="200" r="120" fill="none" stroke="#8BE3AB" strokeOpacity=".3" strokeWidth="30" />
            </svg>
            <span className="relative text-sm font-semibold opacity-80">{live ? "Happening now" : "Your next class"}</span>
            <span className="relative mt-3 flex flex-wrap items-end gap-4 sm:gap-7">
              <span className="bento-display text-[5rem] font-extrabold leading-[.85] sm:text-[7.5rem]">{dayNum(next.startsAt)}</span>
              <span className="pb-1">
                <span className="bento-display block text-lg font-bold sm:text-2xl">{fmt(next.startsAt, { weekday: "long" })}, {fmt(next.startsAt, { month: "long" })}</span>
                <span className="text-[13px] opacity-80 sm:text-base">{time(next.startsAt)} Lagos time, {next.durationMin} minutes</span>
              </span>
            </span>
            <h2 id="next-class" className="bento-display relative mt-4 max-w-2xl text-2xl font-bold leading-[1.12] sm:mt-5 sm:text-[2.125rem]">{next.title}</h2>
            <span className="relative mt-1.5 text-sm opacity-80 sm:text-base">with {next.lecturerName}</span>
            {next.notes && <span className="relative mt-2 max-w-prose text-sm opacity-75">{next.notes}</span>}
            <span className="lg:hidden"><Countdown startsAt={next.startsAt} live={live} compact /></span>
            <span className="relative mt-auto flex flex-col gap-2 pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:gap-3 sm:pt-7">
              {state === "open"
                ? <JoinButton sessionId={next._id} meetingUrl={next.meetingUrl} open className="h-[3.25rem] rounded-full bg-white px-6 text-base text-[#5B2A86] hover:bg-white/90" />
                : <span className="inline-flex h-12 items-center justify-center rounded-full bg-white/14 px-6 text-sm font-semibold text-white/85 sm:h-[3.25rem]">Join opens 15 min before</span>}
              <CalendarButton title={next.title} startsAt={next.startsAt} durationMin={next.durationMin} meetingUrl={next.meetingUrl} className="h-12 rounded-full bg-white px-6 text-[#5B2A86] hover:bg-white/90 sm:h-[3.25rem]" />
              <Link to={`/classes/${next._id}`} className="inline-flex h-11 items-center justify-center gap-1 px-4 text-sm font-semibold hover:underline">Class details <ChevronRight className="size-4" /></Link>
            </span>
            {next.meetingUrl && state !== "open" && <span className="relative mt-3 text-xs opacity-70">The class runs on {meetingProvider(next.meetingUrl)}.</span>}
          </section>
          <Countdown startsAt={next.startsAt} live={live} />

          <WeekStrip classes={upcoming} nextId={next._id} />

          {later.map((s, i) => (
            <Link key={s._id} to={`/classes/${s._id}`} className={cn(tile, "min-h-[11.25rem]", TONES[i % TONES.length])}>
              <span className="text-sm font-semibold opacity-80">Coming up</span>
              <span className="bento-display mt-2 text-[3.125rem] font-extrabold leading-none sm:text-[4rem]">{dayNum(s.startsAt)}</span>
              <span className="text-sm font-semibold sm:text-[15px]">{shortWhen(s.startsAt)}</span>
              <span className="mt-auto line-clamp-2 pt-3 text-[13px] opacity-80 sm:text-sm">{s.title}</span>
            </Link>
          ))}

          {!isRep && (
            <a href="#past" className={cn(tile, "col-span-2 min-h-[11.25rem] bg-[#EDE3F7] text-[#2E1147]", later.length === 1 && "lg:col-span-3", later.length === 0 && "lg:col-span-4")}>
              <span className="text-sm font-semibold opacity-80">Missed a class?</span>
              <span className="bento-display mt-2 text-[1.375rem] font-bold leading-tight sm:mt-3 sm:text-[2rem]">Watch the recording any time.</span>
              <span className="mt-auto pt-4 text-sm opacity-80 sm:text-[15px]">Recordings show below once your lecturer adds them.</span>
            </a>
          )}

          {isRep && (
            <section className={cn(tile, "col-span-2 bg-[#FFF1D6] text-[#4D3405]", later.length === 1 && "lg:col-span-3", later.length === 0 && "lg:col-span-4")}>
              <span className="text-sm font-semibold opacity-80">Class rep corner</span>
              <span className="bento-display mt-2 text-[1.375rem] font-bold leading-tight sm:mt-3 sm:text-[2rem]">Take the register for {fmt(next.startsAt, { weekday: "long" })}'s class.</span>
              <span className="mt-2 hidden text-[15px] opacity-80 sm:block">Only you can see this, because you are the class rep.</span>
              <span className="mt-auto pt-4 sm:pt-5">
                <Link to={`/classes/${next._id}#register`} className="inline-flex h-12 items-center gap-2 rounded-full bg-[#4D3405] px-6 text-sm font-semibold text-[#FFF1D6] sm:text-base"><ClipboardCheck className="size-4" aria-hidden="true" /> Open the register</Link>
              </span>
            </section>
          )}
        </div>
      ) : (
        <section className={`${tile} items-center bg-[#EDE3F7] py-10 text-center text-[#2E1147]`}>
          <span className="bento-display text-3xl font-bold">No class is scheduled yet</span>
          <span className="mx-auto mt-2 max-w-md opacity-80">
            {enrolled ? "When your lecturers schedule the next live class, it will show here with a button to join." : <>Join a cohort to get a class timetable. <Link to="/admissions" className="font-semibold underline">Go to Admissions</Link></>}
          </span>
        </section>
      )}

      <Shelf />
    </div>
  );
}
