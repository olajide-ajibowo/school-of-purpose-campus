import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { format, parseISO } from "date-fns";
import Papa from "papaparse";
import { AlertTriangle, CheckCircle2, Copy, Download, KeyRound, ReceiptText } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { formatMoney } from "@/convex/lib/pricing.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";
import PaymentsSummary from "./payments-summary.tsx";
import RefundButton from "./refund-button.tsx";

type Status = "pending" | "success" | "failed" | "abandoned" | "refunded";
type Provider = "paystack" | "offline";
const LABEL: Record<Status, string> = { pending: "Processing", success: "Paid", failed: "Failed", abandoned: "Not finished", refunded: "Refunded" };
const TONE: Record<Status, string> = {
  pending: "bg-primary/10 text-primary",
  success: "bg-accent/30 text-accent-foreground",
  failed: "bg-muted text-muted-foreground",
  abandoned: "bg-muted text-muted-foreground",
  refunded: "bg-chart-3/15 text-chart-3",
};
const PROVIDER_LABEL: Record<Provider, string> = { paystack: "Paystack", offline: "Bank transfer" };

function SetupCard() {
  const s = useQuery(api.payments.admin.setup, {});
  if (s === undefined) return <Skeleton className="h-28 rounded-2xl" />;
  const ready = s.secretKeySet && s.publicKeySet;
  const copy = async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast.success("Copied");
  };
  return (
    <div className={cn("space-y-3 rounded-2xl border p-5", ready ? "border-accent/50 bg-accent/10" : "border-chart-4/40 bg-chart-4/10")}>
      <p className="flex items-center gap-2 font-semibold">
        {ready ? <CheckCircle2 className="size-5 text-accent-foreground" /> : <KeyRound className="size-5" />}
        {ready ? "Paystack is connected" : "Paystack keys not added yet"}
      </p>
      {!ready && <p className="text-sm text-muted-foreground">Add PAYSTACK_SECRET_KEY and PAYSTACK_PUBLIC_KEY under Advanced, then Secrets. Until then students see a note to pay by bank transfer.</p>}
      {s.webhookUrl && (
        <div className="space-y-1">
          <p className="text-xs font-medium text-muted-foreground">Webhook address to paste into Paystack (Settings, API Keys and Webhooks)</p>
          <div className="flex gap-2">
            <code className="min-w-0 flex-1 truncate rounded-lg bg-background px-3 py-2 text-xs">{s.webhookUrl}</code>
            <Button size="sm" variant="secondary" onClick={() => void copy(s.webhookUrl ?? "")}><Copy className="size-4" /></Button>
          </div>
        </div>
      )}
    </div>
  );
}

function ReviewRow({ id }: { id: Id<"payments"> }) {
  const resolve = useMutation(api.payments.admin.resolveReview);
  const [note, setNote] = useState("");
  const accept = useAction(() => resolve({ paymentId: id, accept: true, note }), "Payment accepted and access opened");
  const reject = useAction(() => resolve({ paymentId: id, accept: false, note }), "Marked as not accepted");
  return (
    <div className="flex w-full flex-col gap-2 pt-2 sm:flex-row">
      <Input placeholder="Note, e.g. Checked on Paystack dashboard" value={note} onChange={(e) => setNote(e.target.value)} className="flex-1" />
      <Button size="sm" disabled={accept.pending} onClick={() => void accept.run()}>Accept</Button>
      <Button size="sm" variant="secondary" disabled={reject.pending} onClick={() => void reject.run()}>Do not accept</Button>
    </div>
  );
}

// "2026-11-03" in the user's own time zone -> UTC instant for the filter.
const startOfDayIso = (d: string) => (d ? new Date(`${d}T00:00:00`).toISOString() : undefined);
const endOfDayIso = (d: string) => (d ? new Date(new Date(`${d}T00:00:00`).getTime() + 86_400_000).toISOString() : undefined);

function downloadCsv(name: string, rows: object[]) {
  const url = URL.createObjectURL(new Blob(["\ufeff" + Papa.unparse(rows)], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function PaymentsPanel({ programmes }: { programmes: { _id: Id<"programmes">; title: string }[] }) {
  const [status, setStatus] = useState<Status | "all">("all");
  const [provider, setProvider] = useState<Provider | "all">("all");
  const [programmeId, setProgrammeId] = useState<string>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const programme = programmes.find((p) => p._id === programmeId);
  const data = useQuery(api.payments.admin.recent, {
    status: status === "all" ? undefined : status,
    provider: provider === "all" ? undefined : provider,
    programmeId: programme?._id,
    fromIso: startOfDayIso(from),
    toIso: endOfDayIso(to),
  });
  const rows = data?.rows;
  const held = rows?.filter((r) => r.needsReview) ?? [];

  const exportCsv = () => {
    if (!rows?.length) return;
    downloadCsv(
      `payments-${format(new Date(), "yyyy-MM-dd")}.csv`,
      rows.map((p) => ({
        Date: format(parseISO(p.paidAt ?? p.createdAt), "yyyy-MM-dd HH:mm"),
        Student: p.studentName,
        Email: p.email,
        Programme: p.programmeTitle,
        Part: p.partsTotal && p.partsTotal > 1 ? `${p.instalmentNumber} of ${p.partsTotal}` : "",
        Amount: (p.amount / 100).toFixed(2),
        Currency: p.currency,
        Status: p.needsReview ? "Check needed" : LABEL[p.status],
        Provider: PROVIDER_LABEL[p.provider],
        Channel: p.channel ?? "",
        Reference: p.reference,
        Note: p.refundNote ?? p.reviewNote ?? "",
      })),
    );
  };

  return (
    <div className="space-y-5">
      <PaymentsSummary />
      <SetupCard />
      {held.length > 0 && (
        <p className="flex items-center gap-2 rounded-xl bg-chart-4/15 px-4 py-3 text-sm font-medium">
          <AlertTriangle className="size-4" /> {held.length} payment{held.length === 1 ? "" : "s"} need{held.length === 1 ? "s" : ""} a check before access opens.
        </p>
      )}

      <div className="space-y-3 rounded-2xl border border-foreground/10 bg-card p-4">
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-lg font-semibold">Payments</h3>
          <Button size="sm" variant="secondary" disabled={!rows?.length} onClick={exportCsv}><Download className="size-4" /> Export CSV</Button>
        </div>
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-5">
          <Select value={status} onValueChange={(v) => setStatus(v as Status | "all")}>
            <SelectTrigger className="w-full" aria-label="Status"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              {(Object.keys(LABEL) as Status[]).map((s) => <SelectItem key={s} value={s}>{LABEL[s]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={provider} onValueChange={(v) => setProvider(v as Provider | "all")}>
            <SelectTrigger className="w-full" aria-label="Paid through"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All methods</SelectItem>
              {(Object.keys(PROVIDER_LABEL) as Provider[]).map((p) => <SelectItem key={p} value={p}>{PROVIDER_LABEL[p]}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={programmeId} onValueChange={setProgrammeId}>
            <SelectTrigger className="col-span-2 w-full lg:col-span-1" aria-label="Programme"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All programmes</SelectItem>
              {programmes.map((p) => <SelectItem key={p._id} value={p._id}>{p.title}</SelectItem>)}
            </SelectContent>
          </Select>
          <Input type="date" aria-label="From date" value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          <Input type="date" aria-label="To date" value={to} min={from || undefined} onChange={(e) => setTo(e.target.value)} />
        </div>
      </div>

      {rows === undefined ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}</div>
      ) : rows.length === 0 ? (
        <Empty className="rounded-2xl border border-dashed">
          <EmptyHeader>
            <EmptyMedia variant="icon"><ReceiptText /></EmptyMedia>
            <EmptyTitle>No payments found</EmptyTitle>
            <EmptyDescription>Payments appear here as soon as students start paying. Try clearing the filters.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <ul className="divide-y divide-foreground/10 overflow-hidden rounded-2xl border bg-card">
            {rows.map((p) => (
              <li key={p._id} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-4">
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{p.studentName} <span className="font-normal text-muted-foreground">· {p.programmeTitle}{p.partsTotal && p.partsTotal > 1 ? `, part ${p.instalmentNumber} of ${p.partsTotal}` : ""}</span></p>
                  <p className="text-xs text-muted-foreground">{format(parseISO(p.paidAt ?? p.createdAt), "d MMM yyyy, h:mm a")} · {p.provider === "offline" ? "Bank transfer" : `Paystack${p.channel ? ` (${p.channel})` : ""}`} · {p.reference}</p>
                </div>
                <span className="font-semibold">{formatMoney(p.amount, p.currency)}</span>
                <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", p.needsReview ? "bg-chart-4/20" : TONE[p.status])}>{p.needsReview ? "Check needed" : LABEL[p.status]}</span>
                {p.status === "success" && !p.needsReview && <RefundButton paymentId={p._id} amount={p.amount} currency={p.currency} studentName={p.studentName} />}
                {p.refundNote && <p className="w-full text-xs text-muted-foreground">Refund note: {p.refundNote}</p>}
                {p.needsReview && (
                  <>
                    <p className="w-full text-xs text-muted-foreground">{p.reviewNote}</p>
                    <ReviewRow id={p._id} />
                  </>
                )}
              </li>
            ))}
          </ul>
          {data?.truncated && <p className="text-center text-xs text-muted-foreground">Showing the newest 300. Narrow the dates to see older payments.</p>}
        </>
      )}
    </div>
  );
}
