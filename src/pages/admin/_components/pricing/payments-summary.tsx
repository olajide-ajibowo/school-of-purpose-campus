import { useQuery } from "convex/react";
import { AlertCircle, CalendarDays, CalendarRange, Ticket, TimerOff } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { formatMoney } from "@/convex/lib/pricing.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";

type Totals = { NGN: number; USD: number; count: number };

const money = (t: Totals) => (t.USD > 0 ? `${formatMoney(t.NGN)} + ${formatMoney(t.USD, "USD")}` : formatMoney(t.NGN));

function Tile({ icon: Icon, label, value, hint }: { icon: typeof Ticket; label: string; value: string; hint: string }) {
  return (
    <div className="rounded-2xl border border-foreground/10 bg-card p-4">
      <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Icon className="size-4 text-primary" /> {label}</p>
      <p className="truncate pt-1 text-2xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{hint}</p>
    </div>
  );
}

// Money received this month and term, and how Campus Pass subscribers stand.
export default function PaymentsSummary() {
  const s = useQuery(api.payments.admin.summary, {});
  if (s === undefined) return <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>;
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <Tile icon={CalendarDays} label="This month" value={money(s.month)} hint={`${s.month.count} paid`} />
      <Tile icon={CalendarRange} label="This term" value={money(s.term)} hint={`${s.term.count} paid since ${new Date(s.termStart).toLocaleDateString("en-GB", { day: "numeric", month: "short" })}`} />
      <Tile icon={Ticket} label="Pass subscribers" value={String(s.subscribers.active)} hint={`${s.subscribers.nonRenewing} not renewing`} />
      <Tile icon={s.subscribers.pastDue > 0 ? AlertCircle : TimerOff} label="Past due" value={String(s.subscribers.pastDue)} hint="Card payment failed" />
    </div>
  );
}
