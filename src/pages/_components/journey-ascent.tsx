import { useEffect, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { BookOpenText, Compass, Rocket, Sprout, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils.ts";

export type AscentStage = { n: string; name: string; tagline: string; text: string };

const ICONS: LucideIcon[] = [Sprout, Compass, BookOpenText, Rocket];
const STEP_HEIGHTS = ["h-24", "h-32", "h-40", "h-48"];
const AUTO_MS = 1600;
// Orb rests this far above the floor, matching each step height (6, 8, 10, 12rem) plus a gap.
const ORB_BOTTOM_REM = [6.6, 8.6, 10.6, 12.6];
// Ghost orbs trail behind the lead orb to leave a comet tail as it hops.
const TRAIL = [{ delay: 0.07, size: "size-4", opacity: 0.55 }, { delay: 0.14, size: "size-3", opacity: 0.35 }, { delay: 0.21, size: "size-2", opacity: 0.2 }];

// A staircase that rises from left to right: tap a step to climb to it.
// Auto-climbs until the visitor takes control.
export default function JourneyAscent({ stages }: { stages: AscentStage[] }) {
  const reduce = useReducedMotion();
  const [active, setActive] = useState(0);
  const [manual, setManual] = useState(false);

  useEffect(() => {
    if (manual || reduce) return;
    const id = window.setInterval(() => setActive((a) => (a + 1) % stages.length), AUTO_MS);
    return () => window.clearInterval(id);
  }, [manual, reduce, stages.length]);

  const pick = (i: number) => {
    setManual(true);
    setActive(i);
  };
  const current = stages[active];

  return (
    <section className="brand-surface relative overflow-hidden bg-primary text-primary-foreground" aria-label="The four stages of the journey">
      <div className="pointer-events-none absolute -left-24 top-0 size-80 rounded-full bg-primary-foreground/10 blur-3xl" />
      <div className="pointer-events-none absolute -right-24 bottom-0 size-80 rounded-full bg-chart-3/40 blur-3xl" />
      <div className="relative mx-auto max-w-4xl px-4 py-12 sm:py-16">
        <p className="text-center text-xs font-semibold uppercase tracking-[0.3em] text-primary-foreground/70">Who you are, and who you are becoming</p>
        <h2 className="mx-auto mt-2 max-w-xl text-balance text-center font-serif text-3xl font-semibold sm:text-4xl">Climb one step at a time</h2>

        <div className="relative mt-10 pt-16">
          {[...TRAIL].reverse().map((t) => (
            <Orb key={t.delay} active={active} reduce={!!reduce} {...t} />
          ))}
          <Orb active={active} reduce={!!reduce} delay={0} size="size-6" opacity={1} lead />
        <div className="grid grid-cols-4 items-end gap-2 sm:gap-4" role="tablist">
          {stages.map((s, i) => {
            const Icon = ICONS[i] ?? Sprout;
            const on = i === active;
            const reached = i <= active;
            return (
              <div key={s.name} className="flex flex-col items-center">
                <button
                  role="tab"
                  aria-selected={on}
                  aria-label={`${s.name}: stage ${i + 1}`}
                  onClick={() => pick(i)}
                  className={cn(
                    "flex w-full cursor-pointer flex-col items-center justify-between rounded-t-2xl border border-b-0 px-1 pb-3 pt-3 transition-colors",
                    STEP_HEIGHTS[i],
                    on ? "border-primary-foreground bg-primary-foreground text-primary" : reached ? "border-primary-foreground/40 bg-primary-foreground/20" : "border-primary-foreground/20 bg-primary-foreground/10 hover:bg-primary-foreground/20",
                  )}
                >
                  <span className="font-serif text-sm opacity-70">{s.n}</span>
                  <Icon className="size-6 sm:size-8" />
                  <span className="text-[10px] font-semibold uppercase tracking-wider sm:text-xs">{s.name}</span>
                </button>
              </div>
            );
          })}
        </div>
        </div>
        <div className="h-1 rounded-full bg-primary-foreground/30" />

        <div className="mt-6 min-h-28 rounded-2xl bg-background p-5 text-foreground shadow-xl sm:p-6" role="tabpanel" aria-live="polite">
          <AnimatePresence mode="wait">
            <motion.div
              key={current.name}
              initial={reduce ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduce ? undefined : { opacity: 0, y: -6 }}
              transition={{ duration: 0.25 }}
            >
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">Stage {current.n} · {current.tagline}</p>
              <h3 className="mt-1 font-serif text-2xl font-semibold">{current.name}</h3>
              <p className="mt-2 text-muted-foreground">{current.text}</p>
            </motion.div>
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}

type OrbProps = { active: number; reduce: boolean; delay: number; size: string; opacity: number; lead?: boolean };

// The orb slides to the next step while its inner part arcs up and lands with a squash, like a hop.
function Orb({ active, reduce, delay, size, opacity, lead }: OrbProps) {
  return (
    <motion.div
      aria-hidden
      className="pointer-events-none absolute z-10 w-0"
      initial={false}
      animate={{ left: `${(active + 0.5) * 25}%`, bottom: `${ORB_BOTTOM_REM[active]}rem` }}
      transition={reduce ? { duration: 0 } : { duration: 0.45, ease: "easeInOut", delay }}
    >
      <motion.span
        key={active}
        className={cn("block -translate-x-1/2 rounded-full bg-primary-foreground", size, lead && "shadow-[0_0_28px_10px] shadow-primary-foreground/70")}
        style={{ opacity }}
        initial={false}
        animate={reduce ? undefined : { y: [0, -56, 0], scaleX: [1, 0.85, 1.35, 1], scaleY: [1, 1.2, 0.7, 1] }}
        transition={{ duration: 0.45, ease: "easeOut", delay, times: [0, 0.5, 0.92, 1] }}
      />
    </motion.div>
  );
}
