import { motion, useReducedMotion } from "motion/react";
import { Compass, Info, KeyRound, ShieldAlert, Target, type LucideIcon } from "lucide-react";
import { STARTERS } from "../_lib/stages.ts";
import BowoOrb from "./bowo-orb.tsx";
import Composer, { type OutgoingAttachment } from "./composer.tsx";

type Props = { busy: boolean; onStart: (text: string, attachments?: OutgoingAttachment[]) => Promise<boolean> };

// One line under each starter question, so students know what they are opening.
const STARTER_HINTS: { icon: LucideIcon; hint: string }[] = [
  { icon: Target, hint: "The solution you were sent to bring" },
  { icon: KeyRound, hint: "The platform your purpose works through" },
  { icon: Compass, hint: "The tasks that carry your purpose out" },
  { icon: ShieldAlert, hint: "The red flags to watch on your path" },
];

export default function BowoHome({ busy, onStart }: Props) {
  const still = useReducedMotion();
  return (
    <section className="brand-surface relative isolate overflow-hidden rounded-[2rem] bg-[linear-gradient(160deg,var(--sidebar),var(--primary)_60%,oklch(0.32_0.14_330))] px-5 pb-8 pt-10 text-sidebar-foreground shadow-xl sm:px-10 sm:pb-10 sm:pt-14">
      <motion.div aria-hidden className="absolute -right-24 -top-24 -z-10 size-80 rounded-full bg-accent/20 blur-3xl" animate={still ? undefined : { scale: [1, 1.12, 1] }} transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }} />
      <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-1/2 bg-[radial-gradient(ellipse_at_bottom,rgb(255_255_255/0.08),transparent_70%)]" />
      <motion.div initial={still ? false : { opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6, ease: "easeOut" }} className="mx-auto flex max-w-2xl flex-col items-center gap-5 text-center">
        <BowoOrb size="lg" />
        <div className="space-y-2">
          <h1 className="text-balance font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Meet BOWO</h1>
          <p className="text-balance text-lg text-sidebar-foreground/85">Big questions about your life? BOWO is awake at 2am too. It listens, digs deeper and helps you see what you were born to do.</p>
        </div>

        <div className="w-full rounded-3xl bg-white/10 p-1.5 shadow-lg ring-1 ring-white/15 backdrop-blur">
          <Composer variant="home" onSend={onStart} disabled={busy} placeholder="What is on your heart today?" />
        </div>
        <p className="-mt-2 text-xs text-sidebar-foreground/70">Type, add a picture or document, or tap the microphone to speak.</p>
      </motion.div>

      <div className="mx-auto mt-8 grid max-w-3xl gap-3 sm:grid-cols-2">
        {STARTERS.map((s, i) => {
          const { icon: Icon, hint } = STARTER_HINTS[i] ?? STARTER_HINTS[0];
          return (
            <motion.button
              key={s.short}
              type="button"
              disabled={busy}
              onClick={() => void onStart(s.full)}
              initial={still ? false : { opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 + i * 0.06, duration: 0.35, ease: "easeOut" }}
              className="group flex cursor-pointer items-center gap-3 rounded-2xl bg-white/10 p-4 text-left ring-1 ring-white/10 transition-colors hover:bg-white/15 hover:ring-accent/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-default disabled:opacity-60"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground"><Icon className="size-5" aria-hidden="true" /></span>
              <span className="min-w-0">
                <span className="block font-serif text-lg font-semibold leading-tight">{s.short}</span>
                <span className="block text-sm text-sidebar-foreground/70">{hint}</span>
              </span>
            </motion.button>
          );
        })}
      </div>

      <p className="mx-auto mt-6 flex max-w-2xl items-start justify-center gap-2 text-center text-xs text-sidebar-foreground/70">
        <Info className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" /> BOWO can make mistakes. Check what it says against the books, your lecturers and the Bible. It helps you reflect; it never declares your purpose.
      </p>
    </section>
  );
}
