import { useMutation, useQuery } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { ShieldCheck } from "lucide-react";
import StaffEmpty from "./staff-empty.tsx";

export default function ModerationTab() {
  const reports = useQuery(api.square.messages.openReports, {});
  const resolve = useMutation(api.square.messages.resolve);
  const act = async (reportId: (typeof reports extends (infer R)[] | undefined ? R : never)["_id"], hideContent: boolean) => {
    await resolve({ reportId, hideContent });
    toast.success(hideContent ? "Content hidden" : "Report dismissed");
  };
  if (reports === undefined) return <Skeleton className="h-20" />;
  if (reports.length === 0) return <StaffEmpty icon={ShieldCheck} title="No open reports" description="When someone reports a post or message, it appears here for review." />;
  return (
    <div className="space-y-3">
      {reports.map((r) => (
        <div key={r._id} className="space-y-3 rounded-2xl border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-semibold">Reported {r.kind}</p>
            <span className="text-xs text-muted-foreground">by {r.reporterName}</span>
          </div>
          <p className="whitespace-pre-wrap rounded-xl bg-muted p-3 text-sm">{r.text}</p>
          <p className="text-sm"><span className="font-medium text-muted-foreground">Reason: </span>{r.reason}</p>
          <div className="flex flex-wrap gap-2 border-t pt-3">
            <Button variant="destructive" onClick={() => act(r._id, true)}>Hide content</Button>
            <Button variant="secondary" onClick={() => act(r._id, false)}>Dismiss</Button>
          </div>
        </div>
      ))}
    </div>
  );
}
