import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { GraduationCap, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { STATUS_TEXT } from "../_lib/referral-status.ts";
import { sectionLabel } from "../_lib/sections.ts";
import { fmtDate } from "@/lib/dates.ts";

function ReferralCard({ r }: { r: Doc<"bowoReferrals"> }) {
  const withdraw = useMutation(api.bowo.referrals.withdraw);
  return (
    <li className="space-y-2 rounded-2xl border bg-card p-4 text-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant={r.status === "feedback_received" ? "default" : "secondary"}>{STATUS_TEXT[r.status]}</Badge>
        <span className="text-xs text-muted-foreground">{fmtDate(r.createdAt)}</span>
      </div>
      <p className="font-medium">{r.question}</p>
      <p className="text-xs text-muted-foreground">Shared {r.shared.length} {r.shared.length === 1 ? "entry" : "entries"} from your profile.</p>
      {r.feedback && (
        <div className="space-y-1 rounded-xl bg-secondary p-3">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">From {r.lecturerName ?? "your lecturer"}</p>
          <p className="whitespace-pre-wrap">{r.feedback}</p>
          {r.recommendation && <p><span className="font-medium">Suggested next step:</span> {r.recommendation}</p>}
        </div>
      )}
      {r.status !== "feedback_received" && (
        <Button size="sm" variant="ghost" onClick={() => { if (window.confirm("Withdraw this request?")) void withdraw({ referralId: r._id }); }}><Trash2 className="size-4" /> Withdraw</Button>
      )}
    </li>
  );
}

export default function ReferralTab({ items }: { items: Doc<"bowoProfileItems">[] }) {
  const referrals = useQuery(api.bowo.referrals.mine, {});
  const submit = useMutation(api.bowo.referrals.submit);
  const [question, setQuestion] = useState("");
  const [step, setStep] = useState("");
  const [picked, setPicked] = useState<Id<"bowoProfileItems">[]>([]);
  const [consent, setConsent] = useState(false);
  const [busy, setBusy] = useState(false);

  const toggle = (id: Id<"bowoProfileItems">) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));

  const send = async () => {
    setBusy(true);
    try {
      await submit({ question, preferredStep: step, itemIds: picked, consent });
      toast.success("Sent. A lecturer will see it in their list.");
      setQuestion(""); setStep(""); setPicked([]); setConsent(false);
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not send. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="space-y-3 rounded-2xl border bg-card p-4">
        <p className="flex items-center gap-2 font-semibold"><GraduationCap className="size-5 text-primary" /> Discuss with a Lecturer</p>
        <p className="text-sm text-muted-foreground">Deeper interpretation and guidance belong with a person. You decide exactly what a lecturer sees. Your conversations are never shared, only what you tick below.</p>
        <div className="space-y-1"><Label htmlFor="rq">What would you like to explore with a lecturer?</Label><Textarea id="rq" rows={3} maxLength={1000} value={question} onChange={(e) => setQuestion(e.target.value)} /></div>
        <div className="space-y-1"><Label htmlFor="rs">Preferred next step (optional)</Label><Input id="rs" maxLength={300} value={step} onChange={(e) => setStep(e.target.value)} placeholder="For example: a short chat, written feedback, a lesson to study" /></div>
        <div className="space-y-2">
          <Label>Entries from your profile to share (optional)</Label>
          {items.length === 0 ? <p className="text-sm text-muted-foreground">You have not saved anything to your profile, so only your question will be sent.</p> : (
            <ul className="max-h-64 space-y-1 overflow-y-auto rounded-xl border p-2">
              {items.map((i) => (
                <li key={i._id}>
                  <label className="flex cursor-pointer items-start gap-2 rounded-lg p-2 text-sm hover:bg-muted">
                    <Checkbox checked={picked.includes(i._id)} onCheckedChange={() => toggle(i._id)} className="mt-0.5" />
                    <span className="min-w-0">
                      <span className="block text-xs text-muted-foreground">{sectionLabel(i.section)} - {i.origin === "ai" ? "BOWO AI observation (tentative)" : "reported by you"}{i.sensitive ? " - marked sensitive" : ""}</span>
                      {i.sensitive ? "Sensitive entry. It will be shared in full if you tick it." : i.text}
                    </span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </div>
        <label className="flex cursor-pointer items-start gap-2 text-sm">
          <Checkbox checked={consent} onCheckedChange={(c) => setConsent(c === true)} className="mt-0.5" />
          <span>I agree to share my name, the question above and the entries I ticked with a School of Purpose lecturer.</span>
        </label>
        <Button disabled={busy || !consent || question.trim().length < 5} onClick={send}>{busy ? "Sending..." : "Send to a lecturer"}</Button>
      </div>

      <section className="space-y-2">
        <h2 className="text-lg font-semibold">My requests</h2>
        {referrals === undefined ? <Skeleton className="h-16" /> : referrals.length === 0 ? <p className="text-sm text-muted-foreground">No requests yet.</p> : <ul className="space-y-2">{referrals.map((r) => <ReferralCard key={r._id} r={r} />)}</ul>}
      </section>
    </div>
  );
}
