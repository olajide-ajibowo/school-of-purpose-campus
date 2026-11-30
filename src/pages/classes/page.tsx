import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { BookOpen, CalendarDays, Check, ChevronRight, ClipboardCheck, PlayCircle, Radio, Video } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { meetingProvider } from "@/convex/live/meetingLink.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Button } from "@/components/ui/button.tsx";
import { fmtDate } from "@/lib/dates.ts";
import { cn } from "@/lib/utils.ts";
import { CalendarButton, JoinButton, classState, countdown } from "./_components/join.tsx";

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" });
const timeOnly = (iso: string) =>
  new Date(iso).toLocaleTimeString("en-GB", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" });

function Guide() {
  const items = [
    { icon: Radio, title: "Live classes", text: "Meet your lecturer at a set time. Join from this page.", to: null },
    { icon: BookOpen, title: "Lessons", text: "Videos and notes to study any time, in Learn.", to: "/learn" },
    { icon: PlayCircle, title: "Missed a class?", text: "Watch its recording under Past classes below.", to: "#past" },
  ];
  return (
    <div className="grid gap-2 sm:grid-cols-3">
      {items.map(({ icon: Icon, title, text, to }) => {
        const body = (
          <>
            <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground"><Icon className="size-4" aria-hidden="true" /></span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold">{title}</span>
              <span className="block text-xs text-muted-foreground">{text}</span>
            </span>
          </>
        );
        const cls = "flex items-start gap-3 rounded-2xl border bg-card/80 p-3";
        return to === null ? <div key={title} className={cls}>{body}</div>
          : to.startsWith("#") ? <a key={title} href={to} className={cn(cls, "hover:bg-muted/60")}>{body}</a>
            : <Link key={title} to={to} className={cn(cls, "hover:bg-muted/60")}>{body}</Link>;
      })}
    </div>
  );
}

export default function ClassesPage() {
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const past = useQuery(api.live.sessions.myPast, {});
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  const enrolled = (enrolments?.length ?? 0) > 0;
  // Re-check every 30 seconds so the Join button lights up on time.
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const id = window.setInterval(() => setNow(Date.now()), 30_000); return () => window.clearInterval(id); }, []);

  const repCohorts = useQuery(api.live.register.myRepCohorts) ?? [];
  const upcoming = (schedule ?? []).filter((s) => classState(s, now) !== "ended");
  const next = upcoming[0];
  const later = upcoming.slice(1);
  const state = next ? classState(next, now) : null;

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <header>
        <h1 className="font-serif text-4xl font-semibold tracking-tight">Lecture Hall</h1>
        <p className="text-muted-foreground">Where you meet your lecturers live, and catch up on classes you missed.</p>
      </header>

      <Guide />

      {schedule === undefined ? <Skeleton className="h-56 rounded-3xl" /> : next ? (
        <section aria-labelledby="next-class" className="brand-surface relative overflow-hidden rounded-3xl bg-[linear-gradient(140deg,var(--sidebar),var(--primary))] p-6 text-sidebar-foreground shadow-lg sm:p-8">
          <div className="pointer-events-none absolute -right-12 -top-12 size-56 rounded-full bg-accent/20 blur-3xl" />
          <div className="relative space-y-4">
            <p className="flex items-center gap-2 text-sm font-medium">
              {state === "open"
                ? <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"><span className="size-1.5 animate-pulse rounded-full bg-white" /> Live now</span>
                : <span className="text-accent">Your next class · {countdown(next.startsAt, now)}</span>}
            </p>
            <div>
              <h2 id="next-class" className="font-serif text-3xl font-semibold leading-tight">{next.title}</h2>
              <p className="mt-1 text-sidebar-foreground/85">{when(next.startsAt)} (Lagos time) · {next.durationMin} min · with {next.lecturerName}</p>
              {next.notes && <p className="mt-2 max-w-prose text-sm text-sidebar-foreground/75">{next.notes}</p>}
            </div>
            <div className="flex flex-wrap gap-2">
              <JoinButton sessionId={next._id} meetingUrl={next.meetingUrl} open={state === "open"} className="rounded-full" />
              <CalendarButton title={next.title} startsAt={next.startsAt} durationMin={next.durationMin} meetingUrl={next.meetingUrl} className="rounded-full" />
              <Button asChild variant="ghost" className="rounded-full text-sidebar-foreground hover:bg-white/10 hover:text-sidebar-foreground"><Link to={`/classes/${next._id}`}>Class details <ChevronRight className="size-4" /></Link></Button>
            </div>
            {repCohorts.includes(next.cohortId) && (
              <Link to={`/classes/${next._id}#register`} className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1.5 text-sm font-medium hover:bg-white/20">
                <ClipboardCheck className="size-4" aria-hidden="true" /> You're the class rep: take the register
              </Link>
            )}
            {next.meetingUrl && state !== "open" && <p className="text-xs text-sidebar-foreground/70">The class runs on {meetingProvider(next.meetingUrl)}. The Join button lights up 15 minutes before the start.</p>}
          </div>
        </section>
      ) : (
        <section className="rounded-3xl border border-dashed bg-card/60 p-8 text-center">
          <CalendarDays className="mx-auto size-8 text-primary" aria-hidden="true" />
          <p className="mt-2 font-serif text-2xl">No class is scheduled yet</p>
          <p className="mx-auto mt-1 max-w-md text-muted-foreground">
            {enrolled ? "When your lecturers schedule the next live class, it will appear here with a button to join." : <>Join a cohort to get a class timetable. <Link to="/admissions" className="text-primary underline">Go to Admissions</Link></>}
          </p>
        </section>
      )}

      {later.length > 0 && (
        <section aria-labelledby="upcoming" className="space-y-2">
          <h2 id="upcoming" className="font-serif text-2xl font-semibold">Coming up</h2>
          <ul className="divide-y overflow-hidden rounded-3xl border bg-card">
            {later.map((s) => (
              <li key={s._id}>
                <Link to={`/classes/${s._id}`} className="flex items-center gap-4 p-4 hover:bg-muted/60">
                  <span className="w-14 shrink-0 rounded-xl bg-secondary py-1.5 text-center text-secondary-foreground">
                    <span className="block font-serif text-xl font-semibold leading-none">{new Date(s.startsAt).toLocaleDateString("en-GB", { day: "numeric", timeZone: "Africa/Lagos" })}</span>
                    <span className="text-xs">{new Date(s.startsAt).toLocaleDateString("en-GB", { month: "short", timeZone: "Africa/Lagos" })}</span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{s.title}</span>
                    <span className="block text-sm text-muted-foreground">{timeOnly(s.startsAt)} · {s.durationMin} min · {s.lecturerName}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section id="past" aria-labelledby="past-h" className="scroll-mt-24 space-y-2">
        <h2 id="past-h" className="font-serif text-2xl font-semibold">Past classes and recordings</h2>
        {past === undefined ? <Skeleton className="h-24 rounded-3xl" /> : past.length === 0 ? (
          <p className="rounded-3xl border bg-card p-5 text-sm text-muted-foreground">Classes you have had will be listed here, with their recordings once your lecturer adds them.</p>
        ) : (
          <ul className="divide-y overflow-hidden rounded-3xl border bg-card">
            {past.map((s) => (
              <li key={s._id} className="flex flex-wrap items-center gap-3 p-4">
                <Link to={`/classes/${s._id}`} className="min-w-0 flex-1 hover:underline hover:decoration-1 hover:underline-offset-4">
                  <span className="block truncate font-medium">{s.title}</span>
                  <span className="block text-sm text-muted-foreground">
                    {fmtDate(s.startsAt)} · {s.lecturerName}
                    {s.attended && <span className="ml-2 inline-flex items-center gap-1 text-chart-2"><Check className="size-3.5" aria-hidden="true" /> You attended</span>}
                  </span>
                </Link>
                {s.recordingUrl ? (
                  <Button asChild size="sm" className="rounded-full"><a href={s.recordingUrl} target="_blank" rel="noreferrer"><Video className="size-4" /> Watch recording</a></Button>
                ) : s.hasRecording ? (
                  <Button asChild size="sm" className="rounded-full"><Link to={`/classes/${s._id}`}><Video className="size-4" /> Watch recording</Link></Button>
                ) : (
                  <span className="text-xs text-muted-foreground">Recording not added yet</span>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
