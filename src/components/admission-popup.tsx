import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { CalendarDays, Sparkles, X } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";

const KEY = (id: string) => `sop-admission-popup-${id}`;
// After "Later", the card stays away for three days.
const SNOOZE_MS = 3 * 24 * 60 * 60 * 1000;

function snoozed(id: string) {
  try {
    const at = Number(localStorage.getItem(KEY(id)) ?? 0);
    return Date.now() - at < SNOOZE_MS;
  } catch {
    return false;
  }
}

const longDate = (d: string) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

// Pops up on the homepage whenever an intake is open for applications.
export default function AdmissionPopup() {
  const rows = useQuery(api.academics.enrolment.openCohorts, {});
  const reduce = useReducedMotion();
  const [show, setShow] = useState(false);
  const today = new Date().toISOString().slice(0, 10);
  const next = (rows ?? [])
    .filter((r) => r.programme?.isPublished !== false && r.cohort.endDate.slice(0, 10) >= today && r.seatsLeft > 0)
    .sort((a, b) => a.cohort.startDate.localeCompare(b.cohort.startDate))[0];
  const id = next?.cohort._id;

  useEffect(() => {
    if (!id || snoozed(id)) return;
    const t = setTimeout(() => setShow(true), 2500);
    return () => clearTimeout(t);
  }, [id]);

  const close = () => {
    setShow(false);
    try {
      if (id) localStorage.setItem(KEY(id), String(Date.now()));
    } catch {
      /* private mode: it simply shows again next visit */
    }
  };

  const started = next ? next.cohort.startDate.slice(0, 10) <= today : false;

  return (
    <AnimatePresence>
      {show && next && (
        <motion.aside
          role="dialog" aria-labelledby="admission-popup-title"
          initial={reduce ? { opacity: 0 } : { opacity: 0, y: 80, scale: 0.92 }}
          animate={reduce ? { opacity: 1 } : { opacity: 1, y: 0, scale: 1 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, y: 60, scale: 0.95 }}
          transition={{ type: "spring", stiffness: 260, damping: 22 }}
          className="fixed inset-x-3 bottom-3 z-50 overflow-hidden rounded-3xl bg-[linear-gradient(150deg,var(--sidebar),var(--primary)_65%,oklch(0.32_0.14_330))] p-5 text-sidebar-foreground shadow-2xl ring-1 ring-white/10 sm:inset-x-auto sm:bottom-6 sm:right-6 sm:w-[380px]"
        >
          {!reduce && (
            <motion.div aria-hidden className="absolute -right-12 -top-12 size-40 rounded-full bg-accent/30 blur-2xl"
              animate={{ scale: [1, 1.25, 1], opacity: [0.6, 1, 0.6] }} transition={{ duration: 4, repeat: Infinity }} />
          )}
          <button type="button" onClick={close} aria-label="Close" className="absolute right-3 top-3 flex size-9 cursor-pointer items-center justify-center rounded-full text-sidebar-foreground/80 hover:bg-white/10 hover:text-sidebar-foreground">
            <X className="size-4" />
          </button>
          <div className="relative space-y-3">
            <span className="inline-flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-semibold text-accent-foreground">
              <span className="relative flex size-2">
                {!reduce && <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent-foreground/60" />}
                <span className="relative inline-flex size-2 rounded-full bg-accent-foreground" />
              </span>
              Admissions open
            </span>
            <div className="pr-6">
              <p id="admission-popup-title" className="font-serif text-2xl font-semibold leading-tight">{next.programme?.title ?? "School of Purpose"}</p>
              <p className="mt-1 text-sm opacity-85">{next.cohort.name.charAt(0) + next.cohort.name.slice(1).toLowerCase()} is now taking applications. It's free.</p>
            </div>
            <p className="flex items-center gap-2 rounded-xl bg-white/10 px-3 py-2 text-sm">
              <CalendarDays className="size-4 shrink-0 text-accent" />
              {started ? "Classes have started. You can still join." : <>Classes begin <span className="font-semibold">{longDate(next.cohort.startDate)}</span></>}
            </p>
            <div className="flex gap-2 pt-1">
              <Button asChild className="flex-1 bg-accent text-accent-foreground hover:bg-accent/90" onClick={close}>
                <Link to="/admissions"><Sparkles /> Apply now</Link>
              </Button>
              <Button variant="ghost" className="text-sidebar-foreground hover:bg-white/10 hover:text-sidebar-foreground" onClick={close}>Later</Button>
            </div>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
  );
}
