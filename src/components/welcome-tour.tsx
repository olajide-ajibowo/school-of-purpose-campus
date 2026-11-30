import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { AnimatePresence, motion } from "motion/react";
import { useMutation } from "convex/react";
import { ArrowLeft, ArrowRight, BookOpen, CalendarDays, ClipboardCheck, Compass, GraduationCap, PartyPopper, Sparkles, Sun, type LucideIcon } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog.tsx";
import { cn } from "@/lib/utils.ts";

type Step = { icon: LucideIcon; eyebrow: string; title: string; body: string; points: string[]; to?: string; cta?: string };

const WELCOME_STEPS: Step[] = [
  {
    icon: Sun,
    eyebrow: "Welcome",
    title: "Your campus, in five places",
    body: "A one-minute tour of where everything lives. You can skip it now and replay it any time from Help.",
    points: ["Learn", "Classes", "Exams", "BOWO AI", "Results"],
  },
  {
    icon: BookOpen,
    eyebrow: "Learn",
    title: "Study at your own pace",
    body: "Your courses, lessons and class work. Pick up exactly where you left off.",
    points: ["Lessons with notes and media", "Class work and assignments", "Progress saved as you go"],
    to: "/learn",
    cta: "Open Learn",
  },
  {
    icon: CalendarDays,
    eyebrow: "Classes",
    title: "Join live classes on Zoom",
    body: "Your timetable is in the Lecture Hall. Tap Join on a class and it opens in Zoom.",
    points: ["Join opens 15 minutes before", "Add classes to your calendar", "Watch recordings afterwards"],
    to: "/classes",
    cta: "See timetable",
  },
  {
    icon: ClipboardCheck,
    eyebrow: "Exams",
    title: "Tests and final exams",
    body: "Everything you need to sit, with clear time limits and instant feedback where it applies.",
    points: ["Upcoming and open exams", "Timed attempts that save safely", "Your past attempts"],
    to: "/assessments",
    cta: "Go to Exams",
  },
  {
    icon: Sparkles,
    eyebrow: "BOWO AI",
    title: "Your study companion",
    body: "Ask anything about purpose and your lessons. Type, send a voice note or share a file.",
    points: ["Explains ideas simply", "Helps you reflect and plan", "Available day and night"],
    to: "/bowo",
    cta: "Talk to BOWO",
  },
  {
    icon: GraduationCap,
    eyebrow: "Results",
    title: "Track how you are doing",
    body: "Grades, attendance and your GPA in one place, with certificates when you complete a programme.",
    points: ["Scores from every exam", "Attendance from your classes", "Certificates to download"],
    to: "/results",
    cta: "View Results",
  },
];

// Shown once a student is admitted: the three places they will use every week.
export const ADMITTED_STEPS: Step[] = [
  {
    icon: PartyPopper,
    eyebrow: "You're in",
    title: "Welcome to the School of Purpose",
    body: "Your admission is through. Three places will carry your journey from here; this takes under a minute.",
    points: ["Learn", "Lecture Hall", "Blueprint"],
  },
  {
    icon: BookOpen,
    eyebrow: "Learn",
    title: "Your lessons, one step at a time",
    body: "Each course is a set of short lessons: watch or read, then do the worksheet. Learn always shows the course you're on, marked Continue here.",
    points: ["Study any time", "Tick off lessons as you go", "Class work is inside each course"],
    to: "/learn",
    cta: "Open Learn",
  },
  {
    icon: CalendarDays,
    eyebrow: "Lecture Hall",
    title: "Where live classes happen",
    body: "Your next class sits at the top with a countdown. Tap Join on Zoom when it turns green, 15 minutes before the start. Joining also marks you present.",
    points: ["Add classes to your calendar", "Missed one? Watch the recording", "Your class rep can help"],
    to: "/classes",
    cta: "Open Lecture Hall",
  },
  {
    icon: Compass,
    eyebrow: "Blueprint",
    title: "Build your Prophetic Blueprint",
    body: "As you learn, you write down your purpose, calling and assignments. Your Blueprint also matches you to your tribe in the Square.",
    points: ["Weekly tracker and routine", "Download it as a PDF", "Your Blueprint Defence at the end"],
    to: "/blueprint",
    cta: "Open Blueprint",
  },
];

export default function WelcomeTour({ open, onClose, steps = WELCOME_STEPS, kind = "welcome" }: { open: boolean; onClose: () => void; steps?: Step[]; kind?: "welcome" | "admitted" }) {
  const markWelcome = useMutation(api.users.markTourSeen);
  const markAdmitted = useMutation(api.users.markAdmittedTourSeen);
  const markSeen = kind === "admitted" ? markAdmitted : markWelcome;
  const STEPS = steps;
  const navigate = useNavigate();
  const [index, setIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const step = STEPS[index]!;
  const last = index === STEPS.length - 1;
  const Icon = step.icon;

  const finish = (to?: string) => {
    // Saving is best-effort: a failure only means the tour might show once more.
    markSeen({}).catch(() => undefined);
    setIndex(0);
    onClose();
    if (to) navigate(to);
  };
  const go = (delta: number) => {
    setDirection(delta);
    setIndex((i) => Math.min(STEPS.length - 1, Math.max(0, i + delta)));
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && finish()}>
      <DialogContent showCloseButton={false} className="gap-0 overflow-hidden p-0 sm:max-w-md">
        <div className="relative overflow-hidden bg-[radial-gradient(ellipse_at_top_left,oklch(0.55_0.17_305/0.35),transparent_65%),radial-gradient(ellipse_at_bottom_right,oklch(0.8_0.16_150/0.35),transparent_60%)] px-6 pb-6 pt-8">
          <AnimatePresence mode="wait" custom={direction}>
            <motion.div
              key={index}
              initial={{ opacity: 0, x: 24 * direction }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -24 * direction }}
              transition={{ duration: 0.22, ease: "easeOut" }}
            >
              <span className="flex size-14 items-center justify-center rounded-2xl bg-primary text-primary-foreground shadow-lg">
                <Icon className="size-7" aria-hidden="true" />
              </span>
              <p className="pt-5 text-xs font-semibold uppercase tracking-[0.18em] text-primary">{step.eyebrow}</p>
              <DialogTitle className="pt-1 font-serif text-2xl font-semibold text-balance">{step.title}</DialogTitle>
              <DialogDescription className="pt-2 text-sm text-muted-foreground">{step.body}</DialogDescription>
              <ul className="flex flex-wrap gap-2 pt-4">
                {step.points.map((p) => (
                  <li key={p} className="rounded-full border border-foreground/10 bg-background/70 px-3 py-1 text-xs font-medium">{p}</li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>
        </div>

        <div className="flex items-center justify-center gap-1.5 pt-4" aria-label={`Step ${index + 1} of ${STEPS.length}`}>
          {STEPS.map((s, i) => (
            <button
              key={s.eyebrow}
              type="button"
              aria-label={`Go to ${s.eyebrow}`}
              aria-current={i === index ? "step" : undefined}
              onClick={() => { setDirection(i > index ? 1 : -1); setIndex(i); }}
              className={cn("h-1.5 cursor-pointer rounded-full transition-all", i === index ? "w-6 bg-primary" : "w-1.5 bg-foreground/20 hover:bg-foreground/40")}
            />
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2 p-4">
          {index === 0 ? (
            <Button variant="ghost" onClick={() => finish()}>Skip tour</Button>
          ) : (
            <Button variant="ghost" onClick={() => go(-1)}><ArrowLeft className="size-4" /> Back</Button>
          )}
          <div className="flex flex-1 justify-end gap-2">
            {step.to && (
              <Button variant="secondary" onClick={() => finish(step.to)}>{step.cta}</Button>
            )}
            {last ? (
              <Button onClick={() => finish(kind === "admitted" ? "/learn" : undefined)}>Start learning</Button>
            ) : (
              <Button onClick={() => go(1)}>{index === 0 ? "Show me" : "Next"} <ArrowRight className="size-4" /></Button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
