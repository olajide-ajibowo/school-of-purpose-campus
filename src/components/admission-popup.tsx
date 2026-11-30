import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Sparkles, X } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";

const KEY = (id: string) => `sop-admission-popup-${id}`;
// After "Maybe later", the announcement stays away for three days.
const SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;
const CONFETTI = ["#8ee6a8", "#ffd24a", "#ffffff", "#e2557a", "#5a7bea", "#ffb347"];

function snoozed(id: string) {
  try {
    return Date.now() - Number(localStorage.getItem(KEY(id)) ?? 0) < SNOOZE_MS;
  } catch {
    return false;
  }
}

const longDate = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

function useCountdown(target: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, target - now);
  return { days: Math.floor(left / 86_400_000), hours: Math.floor(left / 3_600_000) % 24, mins: Math.floor(left / 60_000) % 60, secs: Math.floor(left / 1000) % 60 };
}

// A celebratory announcement in the middle of the homepage whenever an intake is taking applications.
export default function AdmissionPopup() {
  const rows = useQuery(api.academics.enrolment.openCohorts, {});
  const reduce = useReducedMotion();
  const [show, setShow] = useState(false);
  const cta = useRef<HTMLAnchorElement>(null);
  const today = new Date().toISOString().slice(0, 10);
  const next = (rows ?? [])
    .filter((r) => r.programme?.isPublished !== false && r.cohort.endDate.slice(0, 10) >= today && r.seatsLeft > 0)
    .sort((a, b) => a.cohort.startDate.localeCompare(b.cohort.startDate))[0];
  const id = next?.cohort._id;
  const start = next ? new Date(`${next.cohort.startDate.slice(0, 10)}T09:00:00+01:00`).getTime() : 0;
  const count = useCountdown(start);
  const started = next ? start <= Date.now() : false;

  useEffect(() => {
    if (!id || snoozed(id)) return;
    const t = setTimeout(() => setShow(true), 1800);
    return () => clearTimeout(t);
  }, [id]);

  const close = () => {
    setShow(false);
    try {
      if (id) localStorage.setItem(KEY(id), String(Date.now()));
    } catch {
      /* private browsing: it simply shows again next visit */
    }
  };

  useEffect(() => {
    if (!show) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    const f = setTimeout(() => cta.current?.focus(), 600);
    return () => { window.removeEventListener("keydown", onKey); clearTimeout(f); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  const pieces = Array.from({ length: 22 }, (_, i) => {
    const angle = (i / 22) * Math.PI * 2;
    const dist = 140 + (i % 4) * 40;
    return { i, x: Math.cos(angle) * dist, y: Math.sin(angle) * dist * 0.8, color: CONFETTI[i % CONFETTI.length], rot: (i * 47) % 360, w: i % 3 === 0 ? 6 : 10, h: i % 3 === 0 ? 14 : 6 };
  });
  const item = (d: number) => (reduce ? {} : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, transition: { delay: 0.35 + d * 0.08, ease: "easeOut" as const } });

  return (
    <AnimatePresence>
      {show && next && (
        <motion.div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
          onClick={close}
        >
          <motion.div
            role="dialog" aria-modal="true" aria-labelledby="admission-popup-title"
            onClick={(e) => e.stopPropagation()}
            initial={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.6, rotate: -6, y: 40 }}
            animate={reduce ? { opacity: 1 } : { opacity: 1, scale: 1, rotate: 0, y: 0 }}
            exit={reduce ? { opacity: 0 } : { opacity: 0, scale: 0.85, y: 30 }}
            transition={{ type: "spring", stiffness: 220, damping: 16 }}
            className="brand-surface relative w-full max-w-md overflow-visible"
          >
            {!reduce && pieces.map((p) => (
              <motion.span
                key={p.i} aria-hidden
                className="pointer-events-none absolute left-1/2 top-24 rounded-sm"
                style={{ width: p.w, height: p.h, background: p.color }}
                initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
                animate={{ x: p.x, y: [0, p.y, p.y + 220], opacity: [0, 1, 0], rotate: p.rot + 360 }}
                transition={{ duration: 2.4, delay: 0.25 + (p.i % 5) * 0.05, ease: "easeOut" }}
              />
            ))}

            <div className="brand-surface relative overflow-hidden rounded-[2rem] bg-[linear-gradient(160deg,var(--sidebar),var(--primary)_60%,oklch(0.32_0.14_330))] px-6 pb-6 pt-8 text-center text-sidebar-foreground shadow-2xl ring-1 ring-white/15">
              {!reduce && (
                <>
                  <motion.div aria-hidden className="absolute -left-16 -top-16 size-48 rounded-full bg-accent/25 blur-2xl" animate={{ scale: [1, 1.3, 1] }} transition={{ duration: 5, repeat: Infinity }} />
                  <motion.div aria-hidden className="absolute -bottom-20 -right-10 size-56 rounded-full bg-[oklch(0.7_0.18_330/0.35)] blur-3xl" animate={{ scale: [1.2, 1, 1.2] }} transition={{ duration: 6, repeat: Infinity }} />
                </>
              )}
              <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 z-10 flex size-10 cursor-pointer items-center justify-center rounded-full text-sidebar-foreground/80 hover:bg-white/10 hover:text-sidebar-foreground">
                <X className="size-5" />
              </button>

              <div className="relative mx-auto mb-4 flex size-24 items-center justify-center">
                {!reduce && [0, 1].map((r) => (
                  <motion.span key={r} aria-hidden className="absolute inset-0 rounded-full border-2 border-accent"
                    animate={{ scale: [1, 1.8], opacity: [0.7, 0] }} transition={{ duration: 2, repeat: Infinity, delay: r, ease: "easeOut" }} />
                ))}
                <motion.img
                  src="/favicon-192.png" alt="" className="relative size-20 rounded-full bg-white p-2 shadow-lg"
                  animate={reduce ? undefined : { y: [0, -6, 0] }} transition={{ duration: 2.2, repeat: Infinity, ease: "easeInOut" }}
                />
              </div>

              <motion.p {...item(0)} className="relative mx-auto inline-flex items-center gap-2 rounded-full bg-accent px-4 py-1.5 text-sm font-bold text-accent-foreground">
                <Sparkles className="size-4" /> Admissions are open!
              </motion.p>
              <motion.h2 {...item(1)} id="admission-popup-title" className="relative mt-3 font-serif text-3xl font-semibold leading-tight sm:text-4xl">
                You were born for a reason.
              </motion.h2>
              <motion.p {...item(2)} className="relative mt-2 text-sm opacity-90">
                {next.programme?.title ?? "School of Purpose"}, {next.cohort.name.charAt(0) + next.cohort.name.slice(1).toLowerCase()}. Free online classes, real lecturers and your own Prophetic Blueprint.
              </motion.p>

              <motion.div {...item(3)} className="relative mt-5">
                {started ? (
                  <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm font-medium">Classes have started. You can still join.</p>
                ) : (
                  <>
                    <p className="mb-2 text-xs font-semibold uppercase tracking-widest opacity-80">Classes begin {longDate(next.cohort.startDate)}</p>
                    <div className="grid grid-cols-4 gap-2" aria-label={`${count.days} days, ${count.hours} hours to go`}>
                      {[["Days", count.days], ["Hours", count.hours], ["Mins", count.mins], ["Secs", count.secs]].map(([label, n]) => (
                        <div key={label} className="rounded-2xl bg-white/10 py-2.5 ring-1 ring-white/10">
                          <p className="font-serif text-2xl font-semibold tabular-nums">{String(n).padStart(2, "0")}</p>
                          <p className="text-[11px] opacity-75">{label}</p>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </motion.div>

              <motion.div {...item(4)} className="relative mt-5 space-y-2">
                <Button asChild size="lg" className="relative h-12 w-full overflow-hidden rounded-full bg-accent text-base font-bold text-accent-foreground hover:bg-accent/90">
                  <Link ref={cta} to="/admissions" onClick={close}>
                    {!reduce && <motion.span aria-hidden className="absolute inset-y-0 w-16 -skew-x-12 bg-white/40" initial={{ x: "-150%" }} animate={{ x: "700%" }} transition={{ duration: 1.6, repeat: Infinity, repeatDelay: 1.4 }} />}
                    <span className="relative">Apply now, it's free</span>
                  </Link>
                </Button>
                <button type="button" onClick={close} className="w-full cursor-pointer py-2 text-sm font-medium opacity-80 hover:opacity-100">Maybe later</button>
              </motion.div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
