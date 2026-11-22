import { useState } from "react";
import { useAction as useConvexAction, useQuery } from "convex/react";
import { CreditCard, Lock, ShieldCheck, TicketPercent } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { formatMoney, parseMoney, type Currency } from "@/convex/lib/pricing.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { useDebounce } from "@/hooks/use-debounce.ts";
import { cn } from "@/lib/utils.ts";

type Props = { cohortId: Id<"cohorts">; open: boolean; onOpenChange: (open: boolean) => void };

function Choice({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex-1 cursor-pointer rounded-xl border px-3 py-2 text-sm font-medium transition-colors",
        active ? "border-primary bg-primary/10 text-primary" : "border-foreground/10 hover:bg-muted",
      )}
    >
      {children}
    </button>
  );
}

function PayBody({ cohortId }: { cohortId: Id<"cohorts"> }) {
  const [currency, setCurrency] = useState<Currency>("NGN");
  const [parts, setParts] = useState(1);
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<string | undefined>();
  const [amountInput, setAmountInput] = useState("");
  const [debouncedAmount] = useDebounce(amountInput, 400);
  const chosenAmount = debouncedAmount ? (parseMoney(debouncedAmount) ?? undefined) : undefined;

  const options = useQuery(api.payments.student.payOptions, { cohortId, currency, parts, couponCode: coupon, chosenAmount });
  const start = useConvexAction(api.payments.checkout.start);
  const pay = useAction(async () => {
    const { authorizationUrl } = await start({ cohortId, currency, parts, couponCode: coupon, chosenAmount, returnOrigin: window.location.origin });
    window.location.assign(authorizationUrl);
  });

  if (options === undefined) return <Skeleton className="h-56 w-full rounded-2xl" />;
  if (!options.ok) {
    // A bad coupon should not hide the whole screen; let the student remove it.
    return (
      <div className="space-y-3">
        <p className="rounded-xl bg-muted px-4 py-3 text-sm">{options.message}</p>
        {coupon && <Button variant="secondary" onClick={() => setCoupon(undefined)}>Remove coupon</Button>}
      </div>
    );
  }
  const laterPart = options.kind === "instalment" && options.instalmentNumber > 1;

  return (
    <div className="space-y-5">
      <div className="rounded-2xl bg-gradient-to-br from-primary/10 to-accent/20 p-5 text-center">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{laterPart ? `Part ${options.instalmentNumber} of ${options.partsTotal}` : "To pay now"}</p>
        <p className="pt-1 font-serif text-4xl font-semibold">{formatMoney(options.amount, options.currency)}</p>
        {options.partsTotal > 1 && <p className="pt-1 text-xs text-muted-foreground">Full fee {formatMoney(options.planTotal, options.currency)}</p>}
      </div>

      {!laterPart && options.usdAvailable && (
        <div className="flex gap-2">
          <Choice active={currency === "NGN"} onClick={() => setCurrency("NGN")}>Naira (₦)</Choice>
          <Choice active={currency === "USD"} onClick={() => setCurrency("USD")}>Dollars ($)</Choice>
        </div>
      )}

      {!laterPart && options.maxParts > 1 && (
        <div className="space-y-2">
          <p className="text-sm font-medium">How would you like to pay?</p>
          <div className="flex gap-2">
            {Array.from({ length: options.maxParts }, (_, i) => i + 1).map((n) => (
              <Choice key={n} active={parts === n} onClick={() => setParts(n)}>{n === 1 ? "In full" : `${n} parts`}</Choice>
            ))}
          </div>
        </div>
      )}

      {options.payWhatYouCan && (
        <div className="space-y-1.5">
          <label htmlFor="pwyc" className="text-sm font-medium">Your amount</label>
          <Input id="pwyc" inputMode="decimal" placeholder={`From ${formatMoney(options.minimumAmount ?? 0, currency)}`} value={amountInput} onChange={(e) => setAmountInput(e.target.value)} />
        </div>
      )}

      {options.lines.length > 1 && (
        <ul className="space-y-1 rounded-xl border border-foreground/10 p-3 text-sm">
          {options.lines.map((l) => (
            <li key={l.label} className="flex justify-between gap-3">
              <span className="text-muted-foreground">{l.label}</span>
              <span className={cn("font-medium", l.amount < 0 && "text-primary")}>{l.amount < 0 ? "-" : ""}{formatMoney(Math.abs(l.amount), options.currency)}</span>
            </li>
          ))}
        </ul>
      )}

      {!laterPart && !options.payWhatYouCan && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setCoupon(couponInput.trim() || undefined);
          }}
        >
          <div className="relative flex-1">
            <TicketPercent className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input className="pl-9 uppercase" placeholder="Coupon code" value={couponInput} onChange={(e) => setCouponInput(e.target.value)} />
          </div>
          <Button type="submit" variant="secondary">{coupon ? "Change" : "Apply"}</Button>
        </form>
      )}

      {options.onlineReady ? (
        <Button size="lg" className="w-full" disabled={pay.pending} onClick={() => void pay.run()}>
          <CreditCard className="size-4" /> {pay.pending ? "Opening Paystack..." : `Pay ${formatMoney(options.amount, options.currency)}`}
        </Button>
      ) : (
        <p className="flex items-start gap-2 rounded-xl bg-muted px-4 py-3 text-sm">
          <Lock className="mt-0.5 size-4 shrink-0" /> Online payment is being set up. Please contact the school to pay by bank transfer for now.
        </p>
      )}
      <p className="flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
        <ShieldCheck className="size-3.5" /> Secure card, transfer or USSD payment with Paystack
      </p>
    </div>
  );
}

// The pay window used on Admissions, the course lock screen and My payments.
export default function PayDialog({ cohortId, open, onOpenChange }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Pay your fee</DialogTitle>
          <DialogDescription>Your lessons open as soon as Paystack confirms the payment.</DialogDescription>
        </DialogHeader>
        {open && <PayBody cohortId={cohortId} />}
      </DialogContent>
    </Dialog>
  );
}
