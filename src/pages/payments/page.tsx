import { useQuery } from "convex/react";
import { format, parseISO } from "date-fns";
import { motion } from "motion/react";
import { CalendarClock, CheckCircle2, Circle, CreditCard, Download, ReceiptText, Wallet } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { formatMoney } from "@/convex/lib/pricing.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import PayButton from "@/components/payments/pay-button.tsx";
import PlanCard from "./_components/plan-card.tsx";
import { cn } from "@/lib/utils.ts";

const when = (iso: string) => format(parseISO(iso), "d MMM yyyy, h:mm a");

const STATUS: Record<string, { label: string; className: string }> = {
  success: { label: "Paid", className: "bg-accent/30 text-accent-foreground" },
  pending: { label: "Processing", className: "bg-primary/10 text-primary" },
  failed: { label: "Not completed", className: "bg-muted text-muted-foreground" },
  abandoned: { label: "Not completed", className: "bg-muted text-muted-foreground" },
  refunded: { label: "Refunded", className: "bg-chart-3/15 text-chart-3" },
};

function Dues() {
  const dues = useQuery(api.payments.student.myDues, {});
  if (dues === undefined) return <Skeleton className="h-36 w-full rounded-3xl" />;
  if (dues.length === 0) return null;
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">To pay</h2>
      {dues.map((d, i) => (
        <motion.div
          key={d.cohortId}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.06, duration: 0.35, ease: "easeOut" }}
          className="flex flex-col gap-4 rounded-3xl bg-gradient-to-br from-primary/10 via-card to-accent/15 p-5 shadow-sm ring-1 ring-foreground/10 sm:flex-row sm:items-center"
        >
          <span className="grid size-12 shrink-0 place-items-center rounded-2xl bg-primary text-primary-foreground"><Wallet className="size-6" /></span>
          <div className="flex-1 space-y-1">
            <p className="font-semibold">{d.programmeTitle}</p>
            <p className="text-sm text-muted-foreground">
              {d.accessStatus === "partiallyPaid"
                ? `${d.partsPaid} of ${d.feeParts} parts paid${d.nextAmount !== null ? `. Next part ${formatMoney(d.nextAmount, d.currency)}` : ""}`
                : "Your place is reserved. Pay to open your lessons."}
            </p>
            {d.dueAt && (
              <p className="flex items-center gap-1 text-xs font-medium text-primary"><CalendarClock className="size-3.5" /> Due {format(parseISO(d.dueAt), "d MMM yyyy")}</p>
            )}
            {d.schedule.length > 1 && (
              <ol className="flex flex-wrap gap-1.5 pt-2" aria-label="Instalment schedule">
                {d.schedule.map((part) => (
                  <li
                    key={part.number}
                    className={cn(
                      "flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium",
                      part.paid ? "bg-accent/30 text-accent-foreground" : "bg-background ring-1 ring-foreground/10",
                    )}
                  >
                    {part.paid ? <CheckCircle2 className="size-3.5" /> : <Circle className="size-3.5" />}
                    Part {part.number}: {formatMoney(part.amount, d.currency)}
                    {!part.paid && part.dueAt && <span className="text-muted-foreground">· {format(parseISO(part.dueAt), "d MMM")}</span>}
                  </li>
                ))}
              </ol>
            )}
          </div>
          <PayButton cohortId={d.cohortId} size="lg"><CreditCard className="size-4" /> {d.accessStatus === "partiallyPaid" ? "Pay next instalment" : "Pay now"}</PayButton>
        </motion.div>
      ))}
    </section>
  );
}

function History() {
  const payments = useQuery(api.payments.student.myPayments, {});
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Payment history</h2>
      {payments === undefined ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-20 w-full rounded-2xl" />)}</div>
      ) : payments.length === 0 ? (
        <Empty className="rounded-3xl border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon"><ReceiptText /></EmptyMedia>
            <EmptyTitle>No payments yet</EmptyTitle>
            <EmptyDescription>When you pay a fee, it shows here with a receipt you can download.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="divide-y divide-foreground/10 overflow-hidden rounded-2xl border border-foreground/10 bg-card">
          {payments.map((p) => {
            const s = p.needsReview && p.status !== "refunded" ? { label: "Being checked", className: "bg-chart-4/20 text-foreground" } : (STATUS[p.status] ?? STATUS.failed);
            return (
              <li key={p._id} className="flex flex-wrap items-center gap-3 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.programmeTitle}{p.partsTotal && p.partsTotal > 1 ? ` (part ${p.instalmentNumber} of ${p.partsTotal})` : ""}</p>
                  <p className="text-xs text-muted-foreground">{when(p.paidAt ?? p.createdAt)} · {p.provider === "offline" ? "Bank transfer" : "Paystack"} · {p.reference}</p>
                </div>
                <span className="font-semibold">{formatMoney(p.amount, p.currency)}</span>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", s?.className)}>{s?.label}</span>
                {p.receiptUrl && (
                  <Button asChild size="sm" variant="ghost"><a href={p.receiptUrl} target="_blank" rel="noreferrer" aria-label="Download receipt"><Download className="size-4" /> Receipt</a></Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default function PaymentsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-3xl font-semibold">My payments and plan</h1>
        <p className="text-muted-foreground">Your plan, fees, receipts and anything still to pay.</p>
      </div>
      <PlanCard />
      <Dues />
      <History />
    </div>
  );
}
