import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "convex/react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight, BookOpen, Church, DoorOpen, Gamepad2, GraduationCap, Library, Megaphone, Radio, Sparkles, PenLine, Presentation, Trees, Users,
  type LucideIcon,
} from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";

type Sign = { text: string; live?: boolean } | null;
type Building = { id: string; name: string; hint: string; icon: LucideIcon; to: string; tone: "accent" | "primary" | "secondary"; wide?: boolean };

// The original campus colours: fresh green, deep purple and soft mint.
const TONE = {
  accent: "bg-accent text-accent-foreground",
  primary: "brand-surface bg-primary text-primary-foreground",
  secondary: "bg-secondary text-secondary-foreground",
} as const;

const BUILDINGS: Building[] = [
  { id: "bowo", name: "BOWO AI", hint: "Ask anything about your purpose, day or night", icon: Sparkles, to: "/bowo", tone: "primary", wide: true },
  { id: "rooms", name: "Purpose Rooms", hint: "Live audio conversations", icon: Radio, to: "/rooms", tone: "accent" },
  { id: "gate", name: "Admissions Gate", hint: "Register and join a cohort", icon: DoorOpen, to: "/admissions", tone: "accent" },
  { id: "lecture", name: "Lecture Hall", hint: "Live classes", icon: Presentation, to: "/classes", tone: "primary" },
  { id: "library", name: "Library", hint: "Books, notes and resources", icon: Library, to: "/library", tone: "secondary" },
  { id: "studio", name: "Blueprint Studio", hint: "Your Prophetic Blueprint", icon: PenLine, to: "/blueprint", tone: "primary" },
  { id: "graduation", name: "Graduation Square", hint: "Results and certificate", icon: GraduationCap, to: "/results", tone: "accent" },
  { id: "chapel", name: "Chapel", hint: "Devotion, prayer, teaching", icon: Church, to: "/campus/chapel", tone: "secondary" },
  { id: "square", name: "Purpose Square", hint: "Community, tribes and messages", icon: Users, to: "/square", tone: "primary", wide: true },
  { id: "games", name: "Game Centre", hint: "Purpose City and more", icon: Gamepad2, to: "/campus/games", tone: "accent" },
];

const GLASS = "rounded-3xl border border-foreground/10 bg-card/70 p-5 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl";

const lagosHour = () => (new Date().getUTCHours() + 1) % 24;
const partOfDay = () => { const h = lagosHour(); return h < 12 ? "morning" : h < 17 ? "afternoon" : "evening"; };

function Badge({ sign, tone }: { sign: Sign; tone: Building["tone"] }) {
  if (!sign) return null;
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold shadow-sm",
      sign.live ? "bg-red-600 text-white" : tone === "primary" ? "bg-accent text-accent-foreground" : "bg-primary text-primary-foreground",
    )}>
      {sign.live && <span className="size-1.5 animate-pulse rounded-full bg-white" />}
      {sign.text}
    </span>
  );
}

function NextClass() {
  const navigate = useNavigate();
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const next = schedule?.[0];
  return (
    <div className="relative overflow-hidden rounded-3xl bg-sidebar p-5 text-sidebar-foreground shadow-lg">
      <div className="pointer-events-none absolute -right-10 -top-10 size-40 rounded-full bg-accent/20 blur-2xl" />
      <p className="relative text-sm font-medium text-accent">Next class</p>
      {schedule === undefined ? (
        <Skeleton className="mt-3 h-12 w-full" />
      ) : next ? (
        <div className="relative">
          <p className="mt-1 font-serif text-xl font-semibold leading-snug">{next.title}</p>
          <p className="text-sm opacity-75">{new Date(next.startsAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} with {next.lecturerName}</p>
          <Button className="mt-4 rounded-full bg-accent text-accent-foreground hover:bg-accent/90" onClick={() => navigate(`/classes/${next._id}`)}>Take me to class</Button>
        </div>
      ) : (
        <p className="relative mt-1 text-sm opacity-75">No classes on your timetable yet.</p>
      )}
    </div>
  );
}

function Board() {
  const items = useQuery(api.announcements.list, {});
  return (
    <div className={GLASS}>
      <h2 className="mb-3 flex items-center gap-2 font-serif text-lg font-semibold"><Megaphone className="size-4 text-primary" aria-hidden="true" /> Announcements</h2>
      {items === undefined ? <Skeleton className="h-16 w-full" /> : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing posted yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.slice(0, 3).map((a) => (
            <li key={a._id} className="border-l-2 border-accent pl-3">
              <p className="font-medium">{a.title}</p>
              <p className="line-clamp-2 text-sm text-muted-foreground">{a.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function CampusPage() {
  const { viewer } = useViewer();
  const still = useReducedMotion();
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const posts = useQuery(api.square.posts.recentCount, {});
  const blueprint = useQuery(api.blueprint.getMine, {});
  const devotions = useQuery(api.campus.chapel.list, {});

  const next = schedule?.[0];
  const now = Date.now();
  const start = next ? new Date(next.startsAt).getTime() : 0;
  const live = next && now >= start - 15 * 60_000 && now <= start + next.durationMin * 60_000;
  const soon = next && !live && start - now < 24 * 3600_000;
  const signs: Record<string, Sign> = {
    lecture: live ? { text: "Live now", live: true } : soon ? { text: new Date(start).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) } : null,
    square: posts ? { text: `${posts} new today` } : null,
    chapel: devotions?.some((d) => !d.isRead) ? { text: "New devotion" } : null,
    studio: blueprint === null ? { text: "Start here" } : null,
    gate: enrolments && enrolments.length === 0 ? { text: "Apply now" } : null,
  };
  const first = (viewer?.displayName ?? viewer?.name)?.split(" ")[0];

  return (
    <div className="space-y-6">
      <header className="space-y-1">
        <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Campus Square</h1>
        <p className="text-lg text-muted-foreground">
          Good {partOfDay()}{first ? <>, <span className="font-serif font-semibold italic text-primary">{first}</span></> : null}. Where would you like to go?
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="relative rounded-3xl border border-foreground/10 bg-secondary/40 p-4 shadow-[inset_0_1px_0_rgb(255_255_255/0.5)] backdrop-blur-xl sm:p-6">
          <Trees className="absolute right-5 top-5 size-6 text-chart-2/50" aria-hidden="true" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
            {BUILDINGS.map((b, i) => {
              const Icon = b.icon;
              const sign = signs[b.id] ?? null;
              return (
                <motion.div
                  key={b.id}
                  className={cn(b.wide && "col-span-2")}
                  initial={still ? false : { opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04, ease: "easeOut" }}
                >
                  <Link
                    to={b.to}
                    className={cn(
                      "group relative flex h-full min-h-36 flex-col overflow-hidden rounded-2xl p-4 shadow-[0_10px_24px_-14px_rgb(0_0_0/0.5)] ring-1 ring-white/10 transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_0_30px_-4px_oklch(0.82_0.16_150/0.6)] hover:ring-2 hover:ring-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent sm:p-5",
                      TONE[b.tone],
                    )}
                  >
                    <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[linear-gradient(160deg,rgb(255_255_255/0.22),transparent_45%)]" />
                    <Icon aria-hidden="true" strokeWidth={1.25} className="pointer-events-none absolute -bottom-5 -right-5 size-28 opacity-10 transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" />
                    <div className="relative flex items-start justify-between gap-2">
                      <span className="flex size-11 items-center justify-center rounded-xl bg-white/20 shadow-inner"><Icon className="size-6" aria-hidden="true" /></span>
                      <Badge sign={sign} tone={b.tone} />
                    </div>
                    <div className="relative mt-auto pt-5">
                      <p className="flex items-center gap-1 font-serif text-[15px] font-semibold leading-tight [overflow-wrap:anywhere] sm:text-lg">
                        {b.name}
                        <ArrowUpRight className="size-4 shrink-0 opacity-0 transition-opacity group-hover:opacity-80" aria-hidden="true" />
                      </p>
                      <p className="text-xs opacity-80 sm:text-sm">{b.hint}</p>
                    </div>
                  </Link>
                </motion.div>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <NextClass />
          <Board />
        </div>
      </div>

      <div className={GLASS}>
        <h2 className="mb-3 flex items-center gap-2 font-serif text-lg font-semibold"><BookOpen className="size-4 text-primary" aria-hidden="true" /> My progress</h2>
        {enrolments === undefined ? <Skeleton className="h-10 w-full" /> : enrolments.length === 0 ? (
          <p className="text-sm text-muted-foreground">You are not enrolled yet. <Link className="font-medium text-primary underline" to="/admissions">Apply at the Admissions Gate.</Link></p>
        ) : (
          <div className="space-y-3">
            {enrolments.map((e) => {
              const pct = e.totalLessons ? Math.round((e.doneLessons / e.totalLessons) * 100) : 0;
              return (
                <div key={e.enrolment._id} className="space-y-1.5">
                  <div className="flex justify-between gap-3 text-sm"><span className="truncate">{e.programme?.title} <span className="text-muted-foreground">({e.cohort?.name})</span></span><span className="font-medium tabular-nums">{pct}%</span></div>
                  <Progress value={pct} />
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
