import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Download, Send } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { fmtDate } from "@/lib/dates.ts";

const STATUS_LABEL: Record<string, string> = {
  draft: "Draft",
  submitted: "Submitted",
  under_review: "Under review",
  changes_requested: "Changes requested",
  approved: "Approved",
  rejected: "Rejected",
};

export function StatusBadge({ status }: { status: string }) {
  return (
    <span className="rounded-full bg-secondary px-3 py-1 text-xs font-bold uppercase tracking-widest text-secondary-foreground">
      {STATUS_LABEL[status] ?? status}
    </span>
  );
}

function errorText(e: unknown): string {
  return e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong";
}

export default function ReviewPanel({ status, feedback, filled }: { status: string; feedback?: string; filled: number }) {
  const submit = useMutation(api.blueprint.submit);
  const doc = useQuery(api.blueprint.approvedDocument, status === "approved" ? {} : "skip");
  const versions = useQuery(api.blueprint.myVersions, {});
  const [busy, setBusy] = useState(false);

  const send = async () => {
    try {
      await submit({});
      toast.success("Submitted for review");
    } catch (e) {
      toast.error(errorText(e));
    }
  };

  const download = async () => {
    if (!doc) return;
    setBusy(true);
    try {
      const { buildBlueprintPdf } = await import("../_lib/pdf.ts");
      const pdf = await buildBlueprintPdf(doc, window.location.origin);
      pdf.save("my-prophetic-blueprint.pdf");
    } catch {
      toast.error("Could not create the PDF");
    } finally {
      setBusy(false);
    }
  };

  const canSubmit = status === "draft" || status === "changes_requested" || status === "rejected";
  return (
    <div className="space-y-3 rounded-2xl border border-foreground/10 bg-card/60 p-5 backdrop-blur-xl">
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={status} />
        {canSubmit && (
          <Button onClick={send} disabled={filled === 0}>
            <Send className="size-4" /> {status === "draft" ? "Submit for review" : "Resubmit"}
          </Button>
        )}
        {status === "approved" && (
          <Button onClick={download} disabled={!doc || busy}>
            <Download className="size-4" /> Download PDF
          </Button>
        )}
      </div>
      {(status === "submitted" || status === "under_review") && (
        <p className="text-sm text-muted-foreground">A lecturer is reviewing your Blueprint. Editing is paused until it is returned.</p>
      )}
      {feedback && status !== "approved" && (
        <p className="rounded-lg bg-muted p-3 text-sm"><span className="font-semibold">Lecturer feedback: </span>{feedback}</p>
      )}
      {status === "approved" && (
        <p className="text-sm text-muted-foreground">Approved. Editing it will send it back to draft and it must be reviewed again.</p>
      )}
      {versions && versions.length > 0 && (
        <details className="text-sm">
          <summary className="cursor-pointer font-medium">Version history</summary>
          <ul className="mt-2 space-y-1">
            {versions.map((v) => (
              <li key={v._id} className="text-muted-foreground">
                v{v.version} · {fmtDate(v.submittedAt)} · {v.outcome === "pending" ? "Awaiting review" : STATUS_LABEL[v.outcome]}
                {v.reviewerName ? ` by ${v.reviewerName}` : ""}
              </li>
            ))}
          </ul>
        </details>
      )}
    </div>
  );
}
