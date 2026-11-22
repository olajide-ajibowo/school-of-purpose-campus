import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { motion, useReducedMotion } from "motion/react";
import {
  ArrowUpRight, Church, DoorOpen, Gamepad2, GraduationCap, Library, PenLine, Presentation, Users, type LucideIcon,
} from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";
import { PENNANT } from "../square/_lib/tribe-style.ts";

type Sign = { text: string; live?: boolean } | null;
type Place = { id: string; name: string; line: string; to: string; icon: LucideIcon; color: string; span: string };

const PLACES: Place[] = [
  { id: "lecture", name: "Lecture Hall", line: "Live classes with your lecturers", to: "/classes", icon: Presentation, color: "#6d28d9", span: "sm:col-span-2" },
  { id: "library", name: "Library", line: "Books, notes and teachings", to: "/library", icon: Library, color: "#2563eb", span: "" },
  { id: "chapel", name: "Chapel", line: "Devotion, prayer and the Word", to: "/campus/chapel", icon: Church, color: "#7c3aed", span: "" },
  { id: "studio", name: "Blueprint Studio", line: "Build your Prophetic Blueprint", to: "/blueprint", icon: PenLine, color: "#0d9488", span: "" },
  { id: "graduation", name: "Graduation Square", line: "Results and certificate", to: "/results", icon: GraduationCap, color: "#b45309", span: "" },
  { id: "games", name: "Game Centre", line: "Purpose City and more", to: "/campus/games", icon: Gamepad2, color: "#db2777", span: "" },
  { id: "gate", name: "Admissions Gate", line: "Apply and join a cohort", to: "/admissions", icon: DoorOpen, color: "#475569", span: "" },
];

const TRIBE_COLORS = ["#7c3aed", "#db2777", "#2563eb", "#d97706", "#dc2626", "#0891b2", "#c026d3", "#16a34a", "#4f46e5", "#ea580c"];

const lagosHour = () => (new Date().getUTCHours() + 1) % 24;
const greeting = () => { const h = lagosHour(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };

function SignChip({ sign, dark }: { sign: Sign; dark?: boolean }) {
  if (!sign) return null;
  return (
    <span className={cn(
      "inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold",
      sign.live ? "bg-red-600 text-white" : dark ? "bg-amber-400 text-[#1e1b4b]" : "bg-amber-100 text-amber-900",
    )}>
      {sign.live && <span className="size-1.5 animate-pulse rounded-full bg-white" />}
      {sign.text}
    </span>
  );
}

function Tile({ place, sign, extra, i }: { place: Place; sign: Sign; extra?: React.ReactNode; i: number }) {
  const still = useReducedMotion();
  const Icon = place.icon;
  return (
    <motion.div
      className={place.span}
      initial={still ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.05 + i * 0.04, duration: 0.35, ease: "easeOut" }}
    >
      <Link
        to={place.to}
        className="group relative flex h-full min-h-40 flex-col overflow-hidden rounded-3xl border bg-card p-5 shadow-sm transition-[transform,box-shadow] duration-200 hover:-translate-y-0.5 hover:shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="absolute inset-x-0 top-0 h-1 opacity-0 transition-opacity group-hover:opacity-100" style={{ backgroundColor: place.color }} />
        <Icon aria-hidden="true" strokeWidth={1} className="pointer-events-none absolute -bottom-6 -right-6 size-36 opacity-[0.06] transition-transform duration-300 group-hover:scale-105" style={{ color: place.color }} />
        <div className="flex items-start justify-between gap-2">
          <span className="flex size-11 items-center justify-center rounded-2xl" style={{ backgroundColor: `color-mix(in oklab, ${place.color} 12%, transparent)`, color: place.color }}>
            <Icon className="size-5" aria-hidden="true" />
          </span>
          <SignChip sign={sign} />
        </div>
        <div className="mt-auto pt-6">
          <p className="flex items-center gap-1 font-serif text-xl font-semibold leading-tight">
            {place.name}
            <ArrowUpRight className="size-4 opacity-0 transition-opacity group-hover:opacity-60" aria-hidden="true" />
          </p>
          <p className="text-sm text-muted-foreground">{place.line}</p>
          {extra}
        </div>
      </Link>
    </motion.div>
  );
}

export default function CampusPage() {
  const { viewer } = useViewer();
  const still = useReducedMotion();
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const posts = useQuery(api.square.posts.recentCount, {});
  const blueprint = useQuery(api.blueprint.getMine, {});
  const devotions = useQuery(api.campus.chapel.list, {});
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  const tribes = useQuery(api.square.tribes.overview, {});

  const next = schedule?.[0];
  const now = Date.now();
  const start = next ? new Date(next.startsAt).getTime() : 0;
  const live = next && now >= start - 15 * 60_000 && now <= start + next.durationMin * 60_000;
  const soon = next && !live && start - now < 24 * 3600_000;
  const signs: Record<string, Sign> = {
    lecture: live ? { text: "Class is live", live: true } : soon ? { text: `Today, ${new Date(start).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}` } : null,
    chapel: devotions?.some((d) => !d.isRead) ? { text: "New devotion" } : null,
    studio: blueprint === null ? { text: "Start here" } : null,
    gate: enrolments && enrolments.length === 0 ? { text: "Apply now" } : null,
  };
  const myTribes = tribes?.tribes.filter((t) => t.joined).length ?? 0;
  const first = (viewer?.displayName ?? viewer?.name)?.split(" ")[0];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-serif text-4xl font-semibold tracking-tight">{greeting()}{first ? `, ${first}` : ""}</h1>
        <p className="text-muted-foreground">Where would you like to go on campus?</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Purpose Square: the heart of campus. */}
        <motion.div
          className="sm:col-span-2 lg:row-span-2"
          initial={still ? false : { opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: "easeOut" }}
        >
          <Link
            to="/square"
            className="group relative flex h-full min-h-72 flex-col overflow-hidden rounded-3xl bg-[linear-gradient(150deg,#1e1b4b,#312e81_55%,#3b0764)] p-6 text-white shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 sm:p-7"
          >
            <div className="pointer-events-none absolute -right-20 -top-20 size-72 rounded-full bg-amber-400/10 blur-3xl" />
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-white/10"><Users className="size-5 text-amber-300" aria-hidden="true" /></span>
              {!!posts && <SignChip dark sign={{ text: `${posts} new ${posts === 1 ? "post" : "posts"} today` }} />}
            </div>
            <div className="my-6 flex items-end justify-center gap-2.5 sm:gap-3.5" aria-hidden="true">
              {TRIBE_COLORS.map((c, i) => (
                <span key={c} className="flex flex-col items-center transition-transform duration-300 group-hover:-translate-y-1" style={{ transitionDelay: `${i * 25}ms` }}>
                  <span className="h-8 w-5 sm:h-10 sm:w-6" style={{ background: `linear-gradient(160deg, ${c}, color-mix(in oklab, ${c} 60%, black))`, clipPath: PENNANT }} />
                  <span className="h-5 w-px bg-white/30" />
                </span>
              ))}
            </div>
            <div className="mt-auto">
              <p className="flex items-center gap-1 font-serif text-3xl font-semibold">Purpose Square <ArrowUpRight className="size-5 opacity-0 transition-opacity group-hover:opacity-70" aria-hidden="true" /></p>
              <p className="max-w-sm text-white/75">The community, your tribes and private messages, all in one place.</p>
              <p className="mt-3 text-sm text-amber-300">{myTribes > 0 ? `You're in ${myTribes} ${myTribes === 1 ? "tribe" : "tribes"}` : "Find your tribe"}</p>
            </div>
          </Link>
        </motion.div>

        {PLACES.map((p, i) => (
          <Tile
            key={p.id}
            place={p}
            i={i}
            sign={signs[p.id] ?? null}
            extra={p.id === "lecture" && next ? (
              <p className="mt-2 truncate text-sm font-medium" style={{ color: p.color }}>Next: {next.title}, {new Date(next.startsAt).toLocaleString([], { weekday: "short", hour: "numeric", minute: "2-digit" })}</p>
            ) : undefined}
          />
        ))}
      </div>
    </div>
  );
}
