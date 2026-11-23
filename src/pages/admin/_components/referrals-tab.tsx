import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { sectionLabel } from "@/pages/bowo/_lib/sections.ts";
import { STATUS_TEXT } from "@/pages/bowo/_lib/referral-status.ts";
import { Bot } from "lucide-react";
import StaffEmpty from "./staff-empty.tsx";
import { fmtDateTime } from "@/lib/dates.ts";

function Referral({ r }: { r: Doc<"bowoReferrals"> }) {
  const start = useMutation(api.bowo.referrals.startReview);
  const respond = useMutation(api.bowo.referrals.respond);
  const [feedback, setFeedback] = useState(r.feedback ?? "");
  const [rec, setRec] = useState(r.recommendation ?? "");

  const send = async () => {
    try {
      await respond({ referralId: r._id, feedback, recommendation: rec });
      toast.success("Feedback sent to the student");
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not send");
    }
  };

  return (
    <details className="space-y-3 rounded-2xl border bg-card p-4" onToggle={(e) => { if (e.currentTarget.open) void start({ referralId: r._id }); }}>
      <summary className="flex cursor-pointer flex-wrap items-center gap-2 font-semibold">
        {r.studentName} <Badge variant={r.status === "feedback_received" ? "default" : "secondary"}>{STATUS_TEXT[r.status]}</Badge>
        <span className="text-xs font-normal text-muted-foreground">{fmtDateTime(r.createdAt)}</span>
      </summary>
      <div className="mt-3 space-y-3 text-sm">
        <div><p className="text-xs font-semibold uppercase tracking-widest text-primary">Question</p><p className="whitespace-pre-wrap">{r.question}</p></div>
        {r.preferredStep && <div><p className="text-xs font-semibold uppercase tracking-widest text-primary">Preferred next step</p><p>{r.preferredStep}</p></div>}
        <div className="space-y-1">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">Shared by the student</p>
          {r.shared.length === 0 ? <p className="text-muted-foreground">The student shared no profile entries.</p> : (
            <ul className="space-y-1">
              {r.shared.map((s, i) => (
                <li key={i} className="rounded-xl border p-2">
                  <span className="block text-xs text-muted-foreground">{sectionLabel(s.section)} - {s.origin === "ai" ? "BOWO AI observation, tentative (not a fact reported by the student)" : "reported by the student"}</span>
                  {s.text}
                </li>
              ))}
            </ul>
          )}
        </div>
        <Textarea rows={4} value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Your feedback to the student" aria-label="Feedback" />
        <Input value={rec} onChange={(e) => setRec(e.target.value)} placeholder="Recommend a lesson or next step (optional)" aria-label="Recommendation" />
        <Button size="sm" disabled={feedback.trim().length < 5} onClick={send}>{r.status === "feedback_received" ? "Update feedback" : "Send feedback"}</Button>
      </div>
    </details>
  );
}

export default function ReferralsTab() {
  const rows = useQuery(api.bowo.referrals.inbox, {});
  if (rows === undefined) return <Skeleton className="h-20" />;
  if (rows.length === 0) return <StaffEmpty icon={Bot} title="No BOWO AI requests" description="Students send these only by their own choice." />;
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">Opening a request marks it as under review for the student. Treat everything here as confidential.</p>
      {rows.map((r) => <Referral key={r._id} r={r} />)}
    </div>
  );
}
