import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { format } from "date-fns";
import { HandHeart, Mail, MailCheck, MessageCircle } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { ROLES } from "@/pages/vacancies/_lib/roles.ts";
import StaffEmpty from "./staff-empty.tsx";

const roleName = (id: string) => ROLES.find((r) => r.id === id)?.title ?? id;

export default function VolunteersTab() {
  const rows = useQuery(api.vacancies.list, {});
  const setStatus = useMutation(api.vacancies.setStatus);
  const resend = useMutation(api.vacancies.resendStatusEmail);
  const [filter, setFilter] = useState("all");
  const [open, setOpen] = useState<string | null>(null);
  if (rows === undefined) return <Skeleton className="h-20" />;
  if (rows.length === 0) return <StaffEmpty icon={HandHeart} title="No applications yet" description="Applications from the Vacancies page will land here." />;
  const shown = rows.filter((r) => filter === "all" || r.role === filter);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        {[{ id: "all", title: "All" }, ...ROLES].map((r) => (
          <Button key={r.id} size="sm" variant={filter === r.id ? "default" : "outline"} className="rounded-full" onClick={() => setFilter(r.id)}>
            {r.title} ({r.id === "all" ? rows.length : rows.filter((x) => x.role === r.id).length})
          </Button>
        ))}
      </div>
      {shown.map((a) => {
        const wa = a.whatsapp.replace(/\D/g, "");
        return (
          <div key={a._id} className="space-y-3 rounded-2xl border bg-card p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold">{a.name}</p>
                <p className="text-sm text-muted-foreground">{roleName(a.role)}. {a.connection}.</p>
                <div className="mt-1 flex flex-wrap gap-3 text-sm">
                  <a className="inline-flex items-center gap-1 text-primary hover:underline" href={`https://wa.me/${wa}`} target="_blank" rel="noreferrer"><MessageCircle className="size-3.5" />{a.whatsapp}</a>
                  <a className="inline-flex items-center gap-1 text-primary hover:underline" href={`mailto:${a.email}`}><Mail className="size-3.5" />{a.email}</a>
                </div>
              </div>
              <Badge variant={a.status === "shortlisted" ? "default" : a.status === "declined" ? "outline" : "secondary"} className="capitalize">{a.status}</Badge>
            </div>
            {a.voiceUrl && <audio controls src={a.voiceUrl} className="w-full" />}
            {open === a._id ? (
              <dl className="space-y-3 rounded-xl bg-muted p-4 text-sm">
                {Object.entries(a.answers).map(([k, v]) => (
                  <div key={k}><dt className="font-medium">{k}</dt><dd className="whitespace-pre-wrap text-muted-foreground">{v}</dd></div>
                ))}
              </dl>
            ) : null}
            <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-3">
              <div className="flex flex-col gap-1">
                <span className="text-xs text-muted-foreground">{format(new Date(a._creationTime), "d MMM yyyy, h:mm a")}</span>
                {a.status !== "new" && (() => {
                  const label = a.status === "shortlisted" ? "Shortlist email" : "Decline email";
                  const at = a.status === "shortlisted" ? a.shortlistEmailedAt : a.declineEmailedAt;
                  const failed = a.status === "shortlisted" ? a.shortlistEmailError : a.declineEmailError;
                  return at ? (
                    <span className="inline-flex items-center gap-1 text-xs text-primary"><MailCheck className="size-3.5" />{label} sent {format(new Date(at), "d MMM, h:mm a")}</span>
                  ) : (
                    <span className="text-xs text-muted-foreground">{label} {failed ? "failed" : "not sent yet"}.{" "}
                      <button type="button" className="text-primary underline" onClick={() => resend({ id: a._id }).then(() => toast.success(`Sending the email to ${a.name}`)).catch(() => toast.error("Could not send the email"))}>Send it now</button>
                    </span>
                  );
                })()}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="ghost" onClick={() => setOpen(open === a._id ? null : a._id)}>{open === a._id ? "Hide answers" : "Read answers"}</Button>
                <Button size="sm" variant="secondary" onClick={() => setStatus({ id: a._id, status: a.status === "shortlisted" ? "new" : "shortlisted" })}>{a.status === "shortlisted" ? "Unshortlist" : "Shortlist"}</Button>
                {a.status !== "declined" && <Button size="sm" variant="ghost" onClick={() => setStatus({ id: a._id, status: "declined" })}>Decline</Button>}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
