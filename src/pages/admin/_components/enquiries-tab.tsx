import { useMutation, useQuery } from "convex/react";
import { format } from "date-fns";
import { Inbox, Mail } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import StaffEmpty from "./staff-empty.tsx";

export default function EnquiriesTab() {
  const rows = useQuery(api.contact.list, {});
  const setStatus = useMutation(api.contact.setStatus);
  const remove = useMutation(api.contact.remove);
  if (rows === undefined) return <Skeleton className="h-20" />;
  if (rows.length === 0) return <StaffEmpty icon={Inbox} title="No enquiries yet" description="Messages sent from the contact page will land here." />;
  return (
    <div className="space-y-3">
      {rows.map((m) => (
        <div key={m._id} className="space-y-3 rounded-2xl border bg-card p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold">{m.subject || "(no subject)"}</p>
              <p className="text-sm text-muted-foreground">
                {m.name} &middot; <a className="inline-flex items-center gap-1 text-primary underline-offset-2 hover:underline" href={`mailto:${m.email}`}><Mail className="size-3.5" />{m.email}</a>
              </p>
            </div>
            <Badge variant={m.status === "new" ? "default" : "secondary"} className="capitalize">{m.status}</Badge>
          </div>
          <p className="whitespace-pre-wrap rounded-xl bg-muted p-3 text-sm">{m.message}</p>
          <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
            <span className="text-xs text-muted-foreground">{format(new Date(m._creationTime), "d MMM yyyy, h:mm a")}</span>
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" onClick={() => setStatus({ messageId: m._id, status: m.status === "new" ? "handled" : "new" })}>
                Mark as {m.status === "new" ? "handled" : "new"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => remove({ messageId: m._id })}>Delete</Button>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
