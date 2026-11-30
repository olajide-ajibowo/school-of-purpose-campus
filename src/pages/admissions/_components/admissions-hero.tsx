import { motion } from "motion/react";
import { CalendarDays, DoorOpen, Sparkles, UserCheck } from "lucide-react";

const FACTS = [
  { icon: UserCheck, label: "Under 18s with a parent's consent" },
  { icon: CalendarDays, label: "Cohort based" },
  { icon: Sparkles, label: "No entry exam" },
];

// Bright welcome banner for the Admissions Gate.
export default function AdmissionsHero({ weeks }: { weeks: number | undefined }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: "easeOut" }}
      className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[oklch(0.36_0.15_305)] via-[oklch(0.4_0.16_310)] to-[oklch(0.55_0.17_330)] p-6 text-white shadow-xl dark:from-[oklch(0.3_0.13_305)] dark:via-[oklch(0.34_0.14_310)] dark:to-[oklch(0.45_0.15_330)] sm:p-10"
    >
      <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-accent/40 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-20 left-10 size-48 rounded-full bg-white/15 blur-3xl" />
      <motion.div
        aria-hidden
        className="pointer-events-none absolute right-6 top-6 hidden rounded-2xl bg-white/10 p-4 sm:block"
        animate={{ rotate: [0, -6, 0] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
      >
        <DoorOpen className="size-14 opacity-90" />
      </motion.div>
      <div className="relative max-w-xl space-y-4">
        <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold uppercase tracking-[0.18em]">
          <DoorOpen className="size-3.5" /> Admissions Gate
        </p>
        <h1 className="text-balance text-3xl font-semibold leading-tight sm:text-4xl">Your purpose journey starts here.</h1>
        <p className="text-base opacity-90">
          Pick a cohort, fill a short form, and step into {weeks ? `${weeks} weeks` : "a season"} of discovering your calling.
        </p>
        <ul className="flex flex-wrap gap-2 pt-1">
          {FACTS.map(({ icon: Icon, label }) => (
            <li key={label} className="flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium backdrop-blur">
              <Icon className="size-3.5" /> {label}
            </li>
          ))}
        </ul>
      </div>
    </motion.section>
  );
}
