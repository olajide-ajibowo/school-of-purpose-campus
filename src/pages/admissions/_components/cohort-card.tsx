import type { FunctionReturnType } from "convex/server";
import { useEffect, useState } from "react";
import { motion, useReducedMotion } from "motion/react";
import { Link } from "react-router-dom";
import { ArrowRight, CreditCard, FileText, Hourglass } from "lucide-react";
import { format, parseISO } from "date-fns";
import type { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { ACCESS_TYPE_LABELS, formatMoney } from "@/convex/lib/pricing.ts";
import { Button } from "@/components/ui/button.tsx";
import PayButton from "@/components/payments/pay-button.tsx";

export type FormStatus = "submitted" | "approved" | "admitted" | "declined" | "withdrawn" | undefined;
type Offering = FunctionReturnType<typeof api.academics.pricing.publicOfferings>[number];

// On the dark pass panel the buttons switch to mint and translucent white.
const ON_DARK_MAIN = "bg-[#7be0a8] text-[#0d3b24] hover:bg-[#8ff0bb] rounded-full font-bold";
const ON_DARK_SECOND = "bg-white/10 text-white hover:bg-white/20 rounded-full";

function EnrolButton({ cohortId, joined, full, status, due, payWithApplication }: { cohortId: Id<"cohorts">; joined: boolean; full: boolean; status: FormStatus; due: boolean; payWithApplication: boolean }) {
  const formLink = `/admissions/apply/${cohortId}`;
  if (due) {
    return (
      <div className="flex flex-col gap-2">
        <PayButton cohortId={cohortId} size="lg" className={`flex-1 ${ON_DARK_MAIN}`}><CreditCard className="size-4" /> Pay fee to start</PayButton>
        <Button asChild variant="secondary" className={`flex-1 ${ON_DARK_SECOND}`}><Link to={formLink}><FileText className="size-4" /> My admission</Link></Button>
      </div>
    );
  }
  if (status === "submitted") {
    return payWithApplication ? (
      <div className="flex flex-col gap-2">
        <PayButton cohortId={cohortId} className={`flex-1 ${ON_DARK_MAIN}`}><CreditCard className="size-4" /> Pay with application</PayButton>
        <Button asChild variant="secondary" className={`flex-1 ${ON_DARK_SECOND}`}><Link to={formLink}><Hourglass className="size-4" /> Awaiting approval</Link></Button>
      </div>
    ) : (
      <Button asChild variant="secondary" className={`w-full ${ON_DARK_SECOND}`}><Link to={formLink}><Hourglass className="size-4" /> Awaiting approval</Link></Button>
    );
  }
  // Declined or withdrawn: show what happened and let them reapply.
  if (status === "declined" || status === "withdrawn") {
    return (
      <div className="flex flex-col gap-2">
        <Button asChild className={`flex-1 ${ON_DARK_MAIN}`}><Link to={`${formLink}?reapply=1`}>Reapply <ArrowRight className="size-4" /></Link></Button>
        <Button asChild variant="secondary" className={`flex-1 ${ON_DARK_SECOND}`}><Link to={formLink}>See admission update</Link></Button>
      </div>
    );
  }
  if (status === "approved" || status === "admitted" || joined) {
    return (
      <div className="flex flex-col gap-2">
        <Button asChild className={`flex-1 ${ON_DARK_MAIN}`}><Link to="/learn">Start learning <ArrowRight className="size-4" /></Link></Button>
        <Button asChild variant="secondary" className={`flex-1 ${ON_DARK_SECOND}`}>
          <Link to={formLink}><FileText className="size-4" /> {status === "approved" ? "Letter and interview" : status ? "My admission letter" : "Admission form"}</Link>
        </Button>
      </div>
    );
  }
  if (full) return <Button disabled className={`w-full ${ON_DARK_SECOND}`}>Cohort full</Button>;
  return (
    <Button asChild size="lg" className={`w-full ${ON_DARK_MAIN}`}>
      <Link to={formLink}>Apply in 2 minutes <ArrowRight className="size-4" /></Link>
    </Button>
  );
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const niceDate = (d: string) => format(parseISO(d), "d MMM yyyy");

function feeLabel(o: Offering): string {
  if (o.accessType === "paid") {
    const price = o.earlyBirdPriceNgn ?? o.priceNgn;
    return `${formatMoney(price)}${o.earlyBirdPriceNgn !== null ? " early bird" : ""}${o.instalmentParts > 1 ? `, or ${o.instalmentParts} parts` : ""}`;
  }
  if (o.accessType === "payWhatYouCan") return `Pay what you can, from ${formatMoney(o.minimumAmountNgn ?? 0)}`;
  return ACCESS_TYPE_LABELS[o.accessType].label;
}

type Props = {
  cohort: Doc<"cohorts">;
  programme: Doc<"programmes"> | null;
  seatsLeft: number;
  offering: Offering | undefined;
  joined: boolean;
  status: FormStatus;
  // The student has a fee (or the next part) to pay for this cohort.
  due: boolean;
  index: number;
};

// Classes begin at 7pm WAT on the start date.
function useCountdown(startDate: string) {
  const target = new Date(`${startDate}T19:00:00+01:00`).getTime();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(t);
  }, []);
  const left = Math.max(0, target - now);
  return { started: left === 0, days: Math.floor(left / 86_400_000), hours: Math.floor(left / 3_600_000) % 24, mins: Math.floor(left / 60_000) % 60 };
}

const pad = (n: number) => String(n).padStart(2, "0");

// The open seats as one clean row of mint chairs, with the count beside them.
function Seats({ capacity, seatsLeft }: { capacity: number; seatsLeft: number }) {
  const reduce = useReducedMotion();
  const shown = Math.min(seatsLeft, 20);
  return (
    <div className="mt-6 rounded-2xl bg-muted/60 p-4 dark:bg-white/5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold">
          <span className="font-serif text-2xl text-primary">{seatsLeft}</span> {seatsLeft === 1 ? "seat" : "seats"} open
        </p>
        {capacity > 0 && <p className="text-xs text-muted-foreground">of {capacity} in this cohort</p>}
      </div>
      {shown > 0 && (
        <div className="mt-3 flex flex-wrap gap-[6px]" aria-hidden="true">
          {Array.from({ length: shown }).map((_, i) => (
            <motion.span
              key={i}
              initial={reduce ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 + i * 0.04, duration: 0.3 }}
              className="h-[22px] w-[24px] rounded-[7px_7px_4px_4px] bg-[#7be0a8] ring-2 ring-[#7be0a8]/30"
            />
          ))}
          {seatsLeft > shown && <span className="self-center pl-1 text-xs font-semibold text-muted-foreground">+{seatsLeft - shown}</span>}
        </div>
      )}
    </div>
  );
}

// One open cohort, shown as an admission pass with a live countdown and a seat map.
export default function CohortCard({ cohort, programme, seatsLeft, offering, joined, status, due, index }: Props) {
  const reduce = useReducedMotion();
  const weeks = cohort.durationWeeks ?? offering?.counts.weeks;
  const { started, days, hours, mins } = useCountdown(cohort.startDate);
  const facts = [
    { label: "Begins", value: niceDate(cohort.startDate) },
    { label: "Ends", value: niceDate(cohort.endDate) },
    { label: "Live classes", value: "Fri & Sat, 7pm" },
    weeks !== undefined && { label: "Length", value: plural(weeks, "week") },
  ].filter((f): f is { label: string; value: string } => Boolean(f));

  return (
    <motion.article
      id={index === 0 ? "admission-pass" : undefined}
      initial={reduce ? false : { opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 + index * 0.08, duration: 0.5, ease: "easeOut" }}
      className="relative grid scroll-mt-24 overflow-hidden rounded-[26px] border border-foreground/5 bg-card shadow-[0_30px_70px_-20px_rgba(29,15,43,0.45)] dark:border-white/10 dark:shadow-[0_30px_70px_-20px_rgba(0,0,0,0.7)] md:grid-cols-[1fr_270px]"
    >
      <div className="p-6 sm:p-9">
        <p className="text-xs font-bold tracking-[0.08em] text-primary">ADMISSION PASS · {cohort.name.toUpperCase()}</p>
        <h3 className="mt-1.5 font-serif text-3xl font-medium sm:text-[38px] sm:leading-tight">{programme?.title ?? "The Purpose Programme"}</h3>
        <dl className="mt-5 grid grid-cols-2 gap-x-8 gap-y-4 sm:flex sm:flex-wrap">
          {facts.map((f) => (
            <div key={f.label}>
              <dt className="text-xs text-muted-foreground">{f.label}</dt>
              <dd className="text-lg font-semibold">{f.value}</dd>
            </div>
          ))}
        </dl>
        {offering && <p className="mt-4 inline-block rounded-full bg-accent/25 px-3 py-1 text-xs font-semibold text-accent-foreground dark:text-foreground">{feeLabel(offering)}</p>}
        <Seats capacity={cohort.capacity} seatsLeft={seatsLeft} />
      </div>

      <div className="relative flex flex-col items-center justify-center gap-4 border-t-[3px] border-dashed border-background bg-[linear-gradient(160deg,#5b2a86,#2c1442)] p-7 text-center text-white md:border-l-[3px] md:border-t-0">
        <span aria-hidden="true" className="absolute -top-[15px] -left-[15px] hidden size-[30px] rounded-full bg-background md:block" />
        <span aria-hidden="true" className="absolute -bottom-[15px] -left-[15px] hidden size-[30px] rounded-full bg-background md:block" />
        {started ? (
          <p className="font-serif text-2xl">Classes are running</p>
        ) : (
          <>
            <div className="flex gap-2.5" role="timer" aria-label={`${days} days, ${hours} hours and ${mins} minutes until classes begin`}>
              {[
                { v: days, l: "days" },
                { v: hours, l: "hours" },
                { v: mins, l: "mins" },
              ].map(({ v, l }) => (
                <div key={l} className="min-w-[62px] rounded-2xl bg-white/10 px-3 py-2.5">
                  <b className="block font-serif text-[34px] font-medium leading-none">{l === "days" ? v : pad(v)}</b>
                  <span className="text-[11px] text-[#d9c9ea]">{l}</span>
                </div>
              ))}
            </div>
            <p className="text-sm text-[#d9c9ea]">until the doors open</p>
          </>
        )}
        <div className="w-full">
          <EnrolButton cohortId={cohort._id} joined={joined} full={seatsLeft <= 0} status={status} due={due} payWithApplication={!!offering?.payWithApplication} />
        </div>
      </div>
    </motion.article>
  );
}
