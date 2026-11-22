import { motion, useReducedMotion } from "motion/react";
import { BookOpen, Compass, GraduationCap, Lightbulb, Sparkles, Star, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils.ts";

type Blob = { className: string; x: number[]; y: number[]; duration: number };

const BLOBS: Blob[] = [
  { className: "-left-24 top-10 size-72 bg-primary/45 sm:size-[26rem]", x: [0, 60, -20, 0], y: [0, 40, 70, 0], duration: 18 },
  { className: "-right-20 top-1/3 size-64 bg-accent/80 sm:size-[24rem]", x: [0, -50, 20, 0], y: [0, -50, 30, 0], duration: 22 },
  { className: "bottom-0 left-1/3 size-60 bg-chart-3/35 sm:size-80", x: [0, 40, -40, 0], y: [0, -30, 20, 0], duration: 20 },
];

// Deterministic positions so the dots do not jump between renders.
const DOTS = Array.from({ length: 22 }, (_, i) => ({
  left: `${(i * 37) % 100}%`,
  top: `${(i * 53 + 11) % 100}%`,
  size: 4 + ((i * 7) % 9),
  delay: (i % 7) * 0.6,
  duration: 5 + (i % 5) * 1.5,
  green: i % 3 === 0,
}));

const RINGS = [
  { className: "right-[8%] top-[18%] size-40 border-primary/30 sm:size-64", duration: 40, dir: 1 },
  { className: "left-[6%] bottom-[12%] size-28 border-accent/70 sm:size-48", duration: 55, dir: -1 },
];

// Decorative animated backdrop: soft drifting colour, floating dots and slow rotating rings.
type Floater = { icon: LucideIcon; className: string; delay: number; rotate: number };
const FLOATERS: Floater[] = [
  { icon: GraduationCap, className: "right-[6%] top-[14%]", delay: 0, rotate: 12 },
  { icon: BookOpen, className: "right-[26%] top-[30%] hidden sm:flex", delay: 1.2, rotate: -10 },
  { icon: Compass, className: "right-[4%] top-[52%]", delay: 0.6, rotate: 8 },
  { icon: Lightbulb, className: "left-[4%] top-[18%] hidden sm:flex", delay: 1.8, rotate: -8 },
  { icon: Sparkles, className: "left-[8%] bottom-[14%]", delay: 0.9, rotate: 10 },
  { icon: Star, className: "right-[18%] bottom-[10%]", delay: 2.2, rotate: -14 },
];

export default function MotionBackdrop({ className, dense = true }: { className?: string; dense?: boolean }) {
  const reduce = useReducedMotion();
  // Inside the app (dense=false) the backdrop sits behind every page, so keep it light: the large
  // blurred shapes stay still and fewer dots move. Moving blurs under glass cards slowed phones.
  const still = reduce || !dense;
  const dots = dense ? DOTS : DOTS.slice(0, 8);
  return (
    <div aria-hidden className={cn("pointer-events-none absolute inset-0 -z-10 overflow-hidden", className)}>
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_1px_1px,var(--color-primary)_1px,transparent_0)] [background-size:28px_28px] opacity-[0.12]" />
      {BLOBS.map((b, i) => (
        <motion.div
          key={i}
          className={cn("absolute rounded-full blur-3xl dark:opacity-50", b.className)}
          animate={still ? undefined : { x: b.x, y: b.y, scale: [1, 1.12, 0.95, 1] }}
          transition={{ duration: b.duration, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
      {dense && RINGS.map((r, i) => (
        <motion.div
          key={i}
          className={cn("absolute rounded-full border-2 border-dashed", r.className)}
          animate={reduce ? undefined : { rotate: 360 * r.dir }}
          transition={{ duration: r.duration, repeat: Infinity, ease: "linear" }}
        />
      ))}
      {dense && FLOATERS.map(({ icon: Icon, className: pos, delay, rotate }, i) => (
        <motion.div
          key={i}
          className={cn("absolute flex size-12 items-center justify-center rounded-2xl border border-white/60 bg-white/50 text-primary shadow-lg backdrop-blur-md dark:border-white/10 dark:bg-white/5 sm:size-16", pos)}
          initial={{ rotate }}
          animate={reduce ? undefined : { y: [0, -18, 0], rotate: [rotate, -rotate, rotate] }}
          transition={{ duration: 7 + i, delay, repeat: Infinity, ease: "easeInOut" }}
        >
          <Icon className="size-6 sm:size-8" />
        </motion.div>
      ))}
      {dots.map((d, i) => (
        <motion.span
          key={i}
          className={cn("absolute rounded-full", d.green ? "bg-accent" : "bg-primary/40")}
          style={{ left: d.left, top: d.top, width: d.size, height: d.size }}
          animate={reduce ? undefined : { y: [0, -26, 0], opacity: [0.2, 0.9, 0.2] }}
          transition={{ duration: d.duration, delay: d.delay, repeat: Infinity, ease: "easeInOut" }}
        />
      ))}
    </div>
  );
}
