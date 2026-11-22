import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { formatDistanceToNow, parseISO } from "date-fns";
import { Gift, Paperclip, ShieldOff, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { parseMoney } from "@/convex/lib/pricing.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { errorMessage } from "@/hooks/use-action.ts";

type Programme = { _id: Id<"programmes">; title: string };
type Student = { enrolmentId: Id<"enrolments">; name: string; email: string; cohortName: string; accessStatus: string; status: string };
type Mode = { kind: "grant" | "revoke"; student: Student } | null;

const STATUS_LABEL: Record<string, string> = {
  active: "Open",
  pendingPayment: "Awaiting payment",
  partiallyPaid: "Part paid",
  paused: "Paused",
  expired: "Expired",
  revoked: "Removed",
};
const SOURCES = [
  { value: "scholarship", label: "Scholarship" },
  { value: "paid", label: "Bank transfer received" },
  { value: "admin", label: "Other (staff decision)" },
] as const;
type Source = (typeof SOURCES)[number]["value"];

function ChangeDialog({ mode, onClose }: { mode: NonNullable<Mode>; onClose: () => void }) {
  const grant = useMutation(api.academics.pricing.grantAccess);
  const revoke = useMutation(api.academics.pricing.revokeAccess);
  const uploadUrl = useMutation(api.academics.pricing.generateProofUploadUrl);
  const [source, setSource] = useState<Source>("scholarship");
  const [reason, setReason] = useState("");
  const [amount, setAmount] = useState("");
  const [proof, setProof] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const granting = mode.kind === "grant";

  const submit = async () => {
    if (reason.trim().length < 3) return toast.error("Write a short reason so there is a record.");
    const kobo = source === "paid" ? parseMoney(amount) : null;
    if (granting && source === "paid" && !kobo) return toast.error("Enter the amount received.");
    setBusy(true);
    try {
      if (!granting) {
        await revoke({ enrolmentId: mode.student.enrolmentId, reason });
      } else {
        let proofStorageId: Id<"_storage"> | undefined;
        if (proof) {
          const res = await fetch(await uploadUrl({}), { method: "POST", headers: { "Content-Type": proof.type || "application/octet-stream" }, body: proof });
          if (!res.ok) throw new Error("upload");
          proofStorageId = ((await res.json()) as { storageId: Id<"_storage"> }).storageId;
        }
        await grant({ enrolmentId: mode.student.enrolmentId, source, reason, amount: kobo ?? undefined, proofStorageId, proofName: proof?.name });
      }
      toast.success(granting ? "Access granted" : "Access removed");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error && e.message === "upload" ? "The proof file did not upload. Please try again." : errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{granting ? "Grant access" : "Remove access"}</DialogTitle>
          <DialogDescription>
            {mode.student.name} · {mode.student.cohortName}. {granting ? "Their lessons open straight away." : "Their lessons close. Their work is kept."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4">
          {granting && (
            <div className="space-y-1.5">
              <Label>Why</Label>
              <Select value={source} onValueChange={(v) => setSource(SOURCES.find((s) => s.value === v)?.value ?? "scholarship")}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>{SOURCES.map((s) => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          )}
          {granting && source === "paid" && (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="grant-amount">Amount received (₦)</Label>
                <Input id="grant-amount" inputMode="decimal" placeholder="20000" value={amount} onChange={(e) => setAmount(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="grant-proof">Proof of payment</Label>
                <Input id="grant-proof" type="file" accept="image/*,application/pdf" onChange={(e) => setProof(e.target.files?.[0] ?? null)} />
              </div>
            </div>
          )}
          <div className="space-y-1.5">
            <Label htmlFor="grant-reason">Note for the record</Label>
            <Textarea id="grant-reason" rows={3} placeholder={granting ? "Sponsored by Grace Chapel, Lagos" : "Refunded on request"} value={reason} onChange={(e) => setReason(e.target.value)} />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button variant={granting ? "default" : "destructive"} disabled={busy} onClick={() => void submit()}>
            {busy && <Spinner />} {granting ? "Grant access" : "Remove access"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function StudentList({ programmeId }: { programmeId: Id<"programmes"> }) {
  const rows = useQuery(api.academics.pricing.studentsForAccess, { programmeId });
  const [mode, setMode] = useState<Mode>(null);
  const [search, setSearch] = useState("");
  if (rows === undefined) return <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>;
  if (rows.length === 0) {
    return (
      <Empty className="rounded-2xl border bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon"><UsersRound /></EmptyMedia>
          <EmptyTitle>No students yet</EmptyTitle>
          <EmptyDescription>Students appear here once their admission is approved.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  const term = search.trim().toLowerCase();
  const shown = term ? rows.filter((r) => `${r.name} ${r.email}`.toLowerCase().includes(term)) : rows;
  return (
    <div className="space-y-3">
      <Input placeholder="Search by name or email" value={search} onChange={(e) => setSearch(e.target.value)} />
      <ul className="divide-y rounded-2xl border bg-card">
        {shown.map((r) => (
          <li key={r.enrolmentId} className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{r.name}</p>
              <p className="truncate text-xs text-muted-foreground">{r.email} · {r.cohortName}</p>
              {r.history[0] && (
                <p className="mt-1 flex items-center gap-1 text-xs text-muted-foreground">
                  <Paperclip className="size-3" /> {r.history[0].action === "grant" ? "Granted" : "Removed"} by {r.history[0].byName} {formatDistanceToNow(parseISO(r.history[0].createdAt), { addSuffix: true })}: {r.history[0].reason}
                </p>
              )}
            </div>
            <Badge variant={r.accessStatus === "active" ? "default" : "secondary"}>{STATUS_LABEL[r.accessStatus] ?? r.accessStatus}</Badge>
            <div className="flex gap-1">
              {r.accessStatus !== "active" && <Button size="sm" onClick={() => setMode({ kind: "grant", student: r })}><Gift className="size-4" /> Grant</Button>}
              {r.accessStatus !== "revoked" && <Button size="sm" variant="ghost" onClick={() => setMode({ kind: "revoke", student: r })}><ShieldOff className="size-4" /> Remove</Button>}
            </div>
          </li>
        ))}
      </ul>
      {mode && <ChangeDialog key={mode.student.enrolmentId + mode.kind} mode={mode} onClose={() => setMode(null)} />}
    </div>
  );
}

export default function GrantAccessPanel({ programmes }: { programmes: Programme[] }) {
  const [programmeId, setProgrammeId] = useState<Id<"programmes"> | undefined>(programmes[0]?._id);
  if (!programmeId) return <p className="text-sm text-muted-foreground">Create a programme first.</p>;
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Open lessons for scholarship students or bank-transfer payers, or remove access after a refund. Every change is recorded with your name.</p>
      {programmes.length > 1 && (
        <Select value={programmeId} onValueChange={(v) => setProgrammeId(programmes.find((p) => p._id === v)?._id)}>
          <SelectTrigger className="w-full sm:w-80"><SelectValue /></SelectTrigger>
          <SelectContent>{programmes.map((p) => <SelectItem key={p._id} value={p._id}>{p.title}</SelectItem>)}</SelectContent>
        </Select>
      )}
      <StudentList key={programmeId} programmeId={programmeId} />
    </div>
  );
}
