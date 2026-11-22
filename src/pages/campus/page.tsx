import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "convex/react";
import {
  BookOpen,
  Church,
  DoorOpen,
  GraduationCap,
  Library,
  Megaphone,
  PenLine,
  Presentation,
  Trees,
  Utensils,
  Gamepad2,
  BedDouble,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";

type Building = {
  name: string;
  hint: string;
  icon: LucideIcon;
  to: string;
  tone: string;
};

const BUILDINGS: Building[] = [
  { name: "Admissions Gate", hint: "Register and join a cohort", icon: DoorOpen, to: "/admissions", tone: "bg-accent text-accent-foreground" },
  { name: "Lecture Hall", hint: "Live classes", icon: Presentation, to: "/classes", tone: "bg-primary text-primary-foreground" },
  { name: "Library", hint: "Books, notes and resources", icon: Library, to: "/library", tone: "bg-secondary text-secondary-foreground" },
  { name: "Blueprint Studio", hint: "Your Prophetic Blueprint", icon: PenLine, to: "/blueprint", tone: "bg-primary text-primary-foreground" },
  { name: "Graduation Square", hint: "Results and certificate", icon: GraduationCap, to: "/results", tone: "bg-accent text-accent-foreground" },
  { name: "Chapel", hint: "Devotion, prayer, teaching", icon: Church, to: "/campus/chapel", tone: "bg-secondary text-secondary-foreground" },
  { name: "Hostels", hint: "Accountability groups", icon: BedDouble, to: "/campus/hostels", tone: "bg-secondary text-secondary-foreground" },
  { name: "Accommodation", hint: "Approved places to stay", icon: BedDouble, to: "/campus/accommodation", tone: "bg-secondary text-secondary-foreground" },
  { name: "Canteen", hint: "Pairings, notices, polls", icon: Utensils, to: "/campus/canteen", tone: "bg-secondary text-secondary-foreground" },
  { name: "Game Centre", hint: "Seven games", icon: Gamepad2, to: "/campus/games", tone: "bg-secondary text-secondary-foreground" },
];

function Board() {
  const items = useQuery(api.announcements.list, {});
  return (
    <div className="rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-5">
      <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
        <Megaphone className="size-4 text-primary" /> Announcements
      </h2>
      {items === undefined ? (
        <Skeleton className="h-16 w-full" />
      ) : items.length === 0 ? (
        <p className="text-sm text-muted-foreground">Nothing posted yet.</p>
      ) : (
        <ul className="space-y-3">
          {items.map((a) => (
            <li key={a._id}>
              <p className="font-medium">{a.title}</p>
              <p className="text-sm text-muted-foreground">{a.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function NextClass() {
  const navigate = useNavigate();
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const next = schedule?.[0];
  return (
    <div className="rounded-2xl bg-sidebar p-5 text-sidebar-foreground">
      <p className="text-xs font-semibold uppercase tracking-widest text-accent">Next class</p>
      {schedule === undefined ? (
        <Skeleton className="mt-3 h-12 w-full" />
      ) : next ? (
        <>
          <p className="mt-2 font-serif text-xl font-semibold">{next.title}</p>
          <p className="text-sm opacity-75">
            {new Date(next.startsAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} with {next.lecturerName}
          </p>
          <Button className="mt-4 bg-accent text-accent-foreground hover:bg-accent/90" onClick={() => navigate(`/classes/${next._id}`)}>
            Take me to class
          </Button>
        </>
      ) : (
        <p className="mt-2 text-sm opacity-75">No classes scheduled. Enrol to see your timetable.</p>
      )}
    </div>
  );
}

export default function CampusPage() {
  const { viewer } = useViewer();
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Campus Square</h1>
        <p className="text-muted-foreground">Welcome{viewer?.name ? `, ${viewer.name}` : ""}. Choose a building.</p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[2fr_1fr]">
        <div className="relative rounded-3xl border border-foreground/10 bg-secondary/40 backdrop-blur-xl p-4 sm:p-6">
          <Trees className="absolute right-4 top-4 size-6 text-chart-2/60" />
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {BUILDINGS.map((b, i) => {
              const Icon = b.icon;
              const inner = (
                <motion.div
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.04, ease: "easeOut" }}
                  className={cn(
                    "flex h-full cursor-pointer flex-col gap-2 rounded-2xl p-3 sm:p-4 shadow-[0_8px_24px_-12px_rgb(0_0_0/0.4)] ring-1 ring-white/10 transition-all duration-300 hover:scale-[1.04] hover:shadow-[0_0_28px_-4px_oklch(0.82_0.16_150/0.55)] hover:ring-2 hover:ring-accent",
                    b.tone,
                  )}
                >
                  <Icon className="size-7" />
                  <p className="font-serif text-[14px] font-semibold leading-tight [overflow-wrap:anywhere] sm:text-[15px]">{b.name}</p>
                  <p className="text-xs opacity-80">{b.hint}</p>
                </motion.div>
              );
              return (
                <Link key={b.name} to={b.to}>{inner}</Link>
              );
            })}
          </div>
        </div>

        <div className="space-y-4">
          <NextClass />
          <Board />
        </div>
      </div>

      <div className="rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-5">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-semibold">
          <BookOpen className="size-4 text-primary" /> My progress
        </h2>
        {enrolments === undefined ? (
          <Skeleton className="h-10 w-full" />
        ) : enrolments.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            You are not enrolled yet. <Link className="font-medium text-primary underline" to="/admissions">Apply at the Admissions Gate.</Link>
          </p>
        ) : (
          enrolments.map((e) => {
            const pct = e.totalLessons ? Math.round((e.doneLessons / e.totalLessons) * 100) : 0;
            return (
              <div key={e.enrolment._id} className="space-y-1">
                <div className="flex justify-between text-sm">
                  <span>{e.programme?.title} ({e.cohort?.name})</span>
                  <span>{pct}%</span>
                </div>
                <Progress value={pct} />
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
