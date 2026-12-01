import { useLocalPrice } from "@/lib/local-price.ts";
import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { motion } from "motion/react";
import { Check, Crown, GraduationCap, Sparkles, Ticket } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { formatMoney } from "@/convex/lib/pricing.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";

type Period = "monthly" | "term" | "annual";
const PERIODS: { id: Period; label: string; per: string }[] = [
  { id: "monthly", label: "Monthly", per: "/ month" },
  { id: "term", label: "Term", per: "/ 3 months" },
  { id: "annual", label: "Annual", per: "/ year" },
];

const CARD = "relative flex flex-col gap-5 rounded-3xl border border-foreground/10 bg-card p-6 shadow-sm";

function Perks({ items, light }: { items: string[]; light?: boolean }) {
  return (
    <ul className="space-y-2 text-sm">
      {items.map((t) => (
        <li key={t} className="flex gap-2">
          <Check className={cn("mt-0.5 size-4 shrink-0", light ? "text-accent" : "text-primary")} />
          <span>{t}</span>
        </li>
      ))}
    </ul>
  );
}

const reveal = (i: number) => ({
  initial: { opacity: 0, y: 18 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true },
  transition: { delay: i * 0.08, duration: 0.45, ease: "easeOut" as const },
});

// Explorer (free), Campus Pass and paid standalone programmes, all read from the school's settings.
// The classes are free; the certificate has a small fee, paid only on completion.
function CertificateNote() {
  const fees = useQuery(api.academics.pricing.certificateFees, {});
  const sop = fees?.find((f) => /^(school of )?purpose programme$/i.test(f.title)) ?? fees?.find((f) => f.fee);
  const price = useLocalPrice(sop?.fee);
  if (!sop?.fee || !price) return null;
  return (
    <p className="rounded-2xl bg-white/10 px-4 py-3 text-sm text-white/85 md:col-span-2">
      <b className="text-white">Your certificate: {price.main}</b>{price.approx ? ` (${price.approx})` : ""}, paid only when you finish. It keeps the school running, so the classes can stay free for everyone.
    </p>
  );
}

// certificateNote: the certificate fee line under the free card (left off the home page).
export default function PricingSection({ className, certificateNote = true }: { className?: string; certificateNote?: boolean }) {
  const plans = useQuery(api.payments.plans.publicPlans, {});
  const offerings = useQuery(api.academics.pricing.publicOfferings, {});
  const [period, setPeriod] = useState<Period>("term");

  if (plans === undefined || offerings === undefined) {
    return <div className={cn("grid gap-4 lg:grid-cols-3", className)}>{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-96 rounded-3xl" />)}</div>;
  }

  const price = period === "monthly" ? plans.monthlyNgn : period === "term" ? plans.termNgn : plans.annualNgn;
  const saving = period === "monthly" ? 0 : Math.round((1 - price / (plans.monthlyNgn * (period === "term" ? 3 : 12))) * 100);
  const standalone = offerings.filter((o) => o.accessType === "paid" || o.accessType === "payWhatYouCan");
  const inPass = offerings.filter((o) => o.accessType === "pass");
  const showPass = plans.passCheckoutReady;
  const showSingle = standalone.length > 0;

  // Until paid options exist, say plainly that the programme is free.
  if (!showPass && !showSingle) {
    return (
      <motion.div {...reveal(0)} className={cn("mx-auto grid max-w-4xl items-center gap-8 overflow-hidden rounded-3xl bg-gradient-to-br from-[oklch(0.32_0.15_305)] to-[oklch(0.22_0.1_300)] p-8 text-white shadow-xl md:grid-cols-[1fr_1.1fr] md:p-10", className)}>
        <div className="space-y-3">
          <span className="grid size-12 place-items-center rounded-2xl bg-white/15"><Sparkles className="size-6 text-accent" /></span>
          <h3 className="font-serif text-4xl font-semibold leading-tight">Free to join</h3>
          <p className="text-white/80">The Purpose Programme costs nothing. Apply for the next cohort and start learning straight away.</p>
          <Button asChild size="lg" className="mt-2 rounded-full bg-accent text-accent-foreground hover:bg-accent/90"><Link to="/admissions">Apply for the next cohort</Link></Button>
        </div>
        <Perks light items={[
          "Every course and lesson video in the programme",
          "Live classes with real lecturers on Zoom",
          "Your Prophetic Blueprint, reviewed by a lecturer",
          "Tribes, Purpose Square and the campus chapel",
          "A certificate anyone can verify online",
        ]} />
        {certificateNote && <CertificateNote />}
      </motion.div>
    );
  }

  return (
    <div className={cn("grid items-stretch gap-4", showPass && showSingle ? "lg:grid-cols-3" : "lg:grid-cols-2", className)}>
      <motion.div {...reveal(0)} className={CARD}>
        <div className="space-y-2">
          <span className="grid size-11 place-items-center rounded-2xl bg-secondary text-secondary-foreground"><Sparkles className="size-5" /></span>
          <h3 className="text-xl font-semibold">Explorer</h3>
          <p className="text-sm text-muted-foreground">Look around before you commit.</p>
        </div>
        <p><span className="font-serif text-4xl font-semibold">Free</span></p>
        <Perks items={["Free preview lessons", `BOWO AI: ${plans.bowoFreePerMonth} messages a month`, "Explore the campus and chapel", "Apply to any open cohort"]} />
        <Button asChild variant="secondary" className="mt-auto w-full"><Link to="/admissions">Start exploring</Link></Button>
      </motion.div>

      {showPass && <motion.div {...reveal(1)} className={cn(CARD, "border-transparent bg-gradient-to-br from-[oklch(0.32_0.15_305)] to-[oklch(0.22_0.1_300)] text-white shadow-xl lg:-my-3 lg:py-9")}>
        {plans.foundingPlacesLeft > 0 && (
          <span className="absolute -top-3 left-6 inline-flex items-center gap-1 rounded-full bg-accent px-3 py-1 text-xs font-bold text-accent-foreground shadow">
            <Crown className="size-3.5" /> Founding offer: {plans.foundingPlacesLeft} places left
          </span>
        )}
        <div className="space-y-2">
          <span className="grid size-11 place-items-center rounded-2xl bg-white/15"><Ticket className="size-5" /></span>
          <h3 className="text-xl font-semibold">Campus Pass</h3>
          <p className="text-sm text-white/70">Everything in the Pass programmes, one simple plan.</p>
        </div>
        <div role="radiogroup" aria-label="Billing period" className="grid grid-cols-3 gap-1 rounded-xl bg-white/10 p-1 text-sm">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              role="radio"
              aria-checked={period === p.id}
              onClick={() => setPeriod(p.id)}
              className={cn("rounded-lg px-2 py-1.5 font-medium transition-colors", period === p.id ? "bg-white text-[oklch(0.3_0.12_305)]" : "text-white/80 hover:text-white")}
            >
              {p.label}
            </button>
          ))}
        </div>
        <div>
          <p className="flex items-baseline gap-1.5">
            <span className="font-serif text-4xl font-semibold">{formatMoney(price)}</span>
            <span className="text-sm text-white/70">{PERIODS.find((p) => p.id === period)?.per}</span>
          </p>
          <p className="h-5 text-xs font-semibold text-accent">{saving > 0 ? `Save ${saving}% against monthly` : ""}</p>
        </div>
        <Perks light items={[
          inPass.length > 0 ? `Includes ${inPass.map((o) => o.title).join(", ")}` : "Every programme marked Campus Pass",
          `BOWO AI: ${plans.bowoPassPerDay} messages a day`,
          "Live classes, tribes and campus life",
          plans.foundingPlacesLeft > 0 ? `Founding members keep this price for ${plans.foundingLockMonths} months` : "Cancel auto-renew any time",
        ]} />
        <Button
          className="mt-auto w-full bg-accent text-accent-foreground hover:bg-accent/90"
          onClick={() => toast.info(plans.passCheckoutReady ? "Opening checkout..." : "Campus Pass sign-up opens very soon. Apply for a cohort now to save your place.")}
        >
          Get Campus Pass
        </Button>
      </motion.div>}

      {showSingle && <motion.div {...reveal(2)} className={CARD}>
        <div className="space-y-2">
          <span className="grid size-11 place-items-center rounded-2xl bg-primary/10 text-primary"><GraduationCap className="size-5" /></span>
          <h3 className="text-xl font-semibold">Single programmes</h3>
          <p className="text-sm text-muted-foreground">Pay once for one programme. Pay in parts where offered.</p>
        </div>
        {(

          <ul className="space-y-2">
            {standalone.map((o) => (
              <li key={o._id} className="flex items-center justify-between gap-3 rounded-2xl bg-muted/60 px-4 py-3">
                <span className="min-w-0 text-sm font-medium">{o.title}</span>
                <span className="shrink-0 text-right">
                  <span className="block font-semibold">
                    {o.accessType === "payWhatYouCan" ? `From ${formatMoney(o.minimumAmountNgn ?? 0)}` : formatMoney(o.earlyBirdPriceNgn ?? o.priceNgn)}
                  </span>
                  {o.earlyBirdPriceNgn !== null && <span className="block text-xs text-muted-foreground line-through">{formatMoney(o.priceNgn)}</span>}
                  {o.instalmentParts > 1 && <span className="block text-xs text-primary">or {o.instalmentParts} parts</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
        <Button asChild className="mt-auto w-full"><Link to="/admissions">See open cohorts</Link></Button>
      </motion.div>}
    </div>
  );
}
