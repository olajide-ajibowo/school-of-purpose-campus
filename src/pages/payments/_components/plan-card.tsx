import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { format, parseISO } from "date-fns";
import { CalendarClock, Crown, PauseCircle, RefreshCcw, Sparkles, Ticket, XCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";

const day = (iso: string) => format(parseISO(iso), "d MMM yyyy");

const STATUS: Record<string, { label: string; tone: string }> = {
  active: { label: "Active", tone: "bg-accent text-accent-foreground" },
  nonRenewing: { label: "Ends at period end", tone: "bg-white/20 text-white" },
  pastDue: { label: "Payment failed", tone: "bg-destructive text-white" },
  paused: { label: "Paused", tone: "bg-white/20 text-white" },
  cancelled: { label: "Cancelled", tone: "bg-white/20 text-white" },
};

// Plan managing actions arrive with the Campus Pass stage; until then they explain what is coming.
const soon = () => toast.info("Managing your Pass here opens with Campus Pass sign-up, very soon.");

export default function PlanCard() {
  const plan = useQuery(api.payments.plans.myPlan, {});
  if (plan === undefined) return <Skeleton className="h-44 w-full rounded-3xl" />;

  if (plan === null) {
    return (
      <section className="flex flex-col gap-4 rounded-3xl border border-foreground/10 bg-card p-5 sm:flex-row sm:items-center">
        <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-secondary text-secondary-foreground"><Sparkles className="size-6" /></span>
        <div className="flex-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">Your plan</p>
          <p className="text-lg font-semibold">Explorer (free)</p>
          <p className="text-sm text-muted-foreground">Preview lessons and a monthly BOWO allowance. Upgrade to a Campus Pass for every Pass programme.</p>
        </div>
        <Button asChild><Link to="/admissions"><Ticket className="size-4" /> See Campus Pass</Link></Button>
      </section>
    );
  }

  const s = STATUS[plan.status] ?? STATUS.active;
  const renews = plan.status === "active";
  return (
    <section className="space-y-4 rounded-3xl bg-gradient-to-br from-[oklch(0.32_0.15_305)] to-[oklch(0.22_0.1_300)] p-5 text-white shadow-lg sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-white/60">Your plan</p>
          <p className="flex items-center gap-2 text-2xl font-semibold"><Ticket className="size-6" /> Campus Pass</p>
        </div>
        <span className={cn("rounded-full px-3 py-1 text-xs font-bold", s?.tone)}>{s?.label}</span>
      </div>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-2xl bg-white/10 p-3">
          <p className="flex items-center gap-1 text-xs text-white/60"><CalendarClock className="size-3.5" /> {renews ? "Next renewal" : "Access until"}</p>
          <p className="font-semibold">{day(renews ? plan.currentPeriodEnd : plan.graceEnds)}</p>
        </div>
        <div className="rounded-2xl bg-white/10 p-3">
          <p className="text-xs text-white/60">Paid months in a row</p>
          <p className="font-semibold">{plan.consecutivePaidMonths}</p>
        </div>
        <div className="rounded-2xl bg-white/10 p-3">
          <p className="flex items-center gap-1 text-xs text-white/60">{plan.foundingMember && <Crown className="size-3.5 text-accent" />} Price</p>
          <p className="font-semibold">{plan.foundingMember && plan.priceLockedUntil ? `Locked until ${day(plan.priceLockedUntil)}` : "Standard"}</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" className="bg-white text-[oklch(0.3_0.12_305)] hover:bg-white/90" onClick={soon}><RefreshCcw className="size-4" /> Update card</Button>
        <Button size="sm" variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={soon} disabled={plan.pausesLeft === 0}><PauseCircle className="size-4" /> Pause {plan.pausesLeft === 0 ? "(used this year)" : "for a month"}</Button>
        {renews && <Button size="sm" variant="ghost" className="text-white hover:bg-white/10 hover:text-white" onClick={soon}><XCircle className="size-4" /> Cancel auto-renew</Button>}
      </div>
    </section>
  );
}
