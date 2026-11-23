import type { FunctionReturnType } from "convex/server";
import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { ArrowRight, BookOpen, CalendarDays, Clock, CreditCard, FileText, Hourglass, Layers, Users } from "lucide-react";
import { format, parseISO } from "date-fns";
import type { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { ACCESS_TYPE_LABELS, formatMoney } from "@/convex/lib/pricing.ts";
import { Button } from "@/components/ui/button.tsx";
import Ribbon from "@/components/ribbon.tsx";
import PayButton from "@/components/payments/pay-button.tsx";

export type FormStatus = "submitted" | "approved" | "admitted" | "declined" | "withdrawn" | undefined;
type Offering = FunctionReturnType<typeof api.academics.pricing.publicOfferings>[number];

function EnrolButton({ cohortId, joined, full, status, due, payWithApplication }: { cohortId: Id<"cohorts">; joined: boolean; full: boolean; status: FormStatus; due: boolean; payWithApplication: boolean }) {
  const formLink = `/admissions/apply/${cohortId}`;
  if (due) {
    return (
      <div className="flex flex-col gap-2 sm:flex-row">
        <PayButton cohortId={cohortId} size="lg" className="flex-1"><CreditCard className="size-4" /> Pay fee to start</PayButton>
        <Button asChild variant="secondary" className="flex-1"><Link to={formLink}><FileText className="size-4" /> My admission</Link></Button>
      </div>
    );
  }
  if (status === "submitted") {
    return payWithApplication ? (
      <div className="flex flex-col gap-2 sm:flex-row">
        <PayButton cohortId={cohortId} className="flex-1"><CreditCard className="size-4" /> Pay with application</PayButton>
        <Button asChild variant="secondary" className="flex-1"><Link to={formLink}><Hourglass className="size-4" /> Awaiting approval</Link></Button>
      </div>
    ) : (
      <Button asChild variant="secondary" className="w-full"><Link to={formLink}><Hourglass className="size-4" /> Awaiting approval</Link></Button>
    );
  }
  // Declined or withdrawn: show what happened and let them reapply.
  if (status === "declined" || status === "withdrawn") {
    return (
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild className="flex-1"><Link to={`${formLink}?reapply=1`}>Reapply <ArrowRight className="size-4" /></Link></Button>
        <Button asChild variant="secondary" className="flex-1"><Link to={formLink}>See admission update</Link></Button>
      </div>
    );
  }
  if (status === "approved" || status === "admitted" || joined) {
    return (
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button asChild className="flex-1"><Link to="/learn">Start learning <ArrowRight className="size-4" /></Link></Button>
        <Button asChild variant="secondary" className="flex-1">
          <Link to={formLink}><FileText className="size-4" /> {status === "approved" ? "Letter and interview" : status ? "My admission letter" : "Admission form"}</Link>
        </Button>
      </div>
    );
  }
  if (full) return <Button disabled className="w-full">Cohort full</Button>;
  return (
    <Button asChild size="lg" className="w-full">
      <Link to={formLink}>Apply now <ArrowRight className="size-4" /></Link>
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

export default function CohortCard({ cohort, programme, seatsLeft, offering, joined, status, due, index }: Props) {
  const weeks = cohort.durationWeeks ?? offering?.counts.weeks;
  const filled = cohort.capacity > 0 ? Math.min(100, ((cohort.capacity - seatsLeft) / cohort.capacity) * 100) : 100;
  const stats = [
    weeks !== undefined && { icon: Clock, label: plural(weeks, "week") },
    offering && offering.counts.courses > 0 && { icon: Layers, label: plural(offering.counts.courses, "course") },
    offering && offering.counts.lessons > 0 && { icon: BookOpen, label: plural(offering.counts.lessons, "lesson") },
  ].filter((s): s is { icon: typeof Clock; label: string } => Boolean(s));

  return (
    <motion.article
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.1 + index * 0.08, duration: 0.45, ease: "easeOut" }}
      className="relative flex flex-col gap-4 overflow-hidden rounded-3xl border border-foreground/10 bg-card p-5 shadow-lg transition-transform duration-300 hover:-translate-y-1 sm:p-6"
    >
      <Ribbon
        label={seatsLeft <= 0 ? "Full" : seatsLeft <= 5 ? `${seatsLeft} left` : "Open"}
        tone={seatsLeft <= 0 ? "full" : seatsLeft <= 5 ? "filling" : "open"}
      />
      <div className="space-y-1 pr-14">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">{cohort.name}</p>
        <h3 className="text-xl font-semibold leading-snug">{programme?.title}</h3>
      </div>

      <div className="flex items-center gap-3 rounded-2xl bg-muted/60 p-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
          <CalendarDays className="size-5" />
        </span>
        <div className="text-sm">
          <p className="font-semibold">{niceDate(cohort.startDate)}</p>
          <p className="text-muted-foreground">to {niceDate(cohort.endDate)}</p>
        </div>
      </div>

      {stats.length > 0 && (
        <ul className="grid grid-cols-3 gap-2 text-center">
          {stats.map(({ icon: Icon, label }) => (
            <li key={label} className="rounded-xl border border-foreground/10 px-2 py-2.5">
              <Icon className="mx-auto mb-1 size-4 text-primary" />
              <span className="text-xs font-medium">{label}</span>
            </li>
          ))}
        </ul>
      )}

      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="flex items-center gap-1 font-medium"><Users className="size-3.5" /> {plural(seatsLeft, "seat")} left</span>
          {offering && <span className="rounded-full bg-accent/30 px-2.5 py-0.5 font-semibold text-accent-foreground">{feeLabel(offering)}</span>}
        </div>
        <div className="h-2 overflow-hidden rounded-full bg-muted">
          <motion.div
            className="h-full rounded-full bg-gradient-to-r from-accent to-primary"
            initial={{ width: 0 }}
            animate={{ width: `${filled}%` }}
            transition={{ delay: 0.4, duration: 0.8, ease: "easeOut" }}
          />
        </div>
      </div>

      <div className="mt-auto">
        <EnrolButton cohortId={cohort._id} joined={joined} full={seatsLeft <= 0} status={status} due={due} payWithApplication={!!offering?.payWithApplication} />
      </div>
    </motion.article>
  );
}
