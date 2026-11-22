import { useState } from "react";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { useMutation, useQuery } from "convex/react";
import { format } from "date-fns";
import { Award, CalendarClock, FileText, GraduationCap } from "lucide-react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { PROOFS, TRACKER } from "@/convex/lib/journey.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { BLUEPRINT_ITEMS } from "@/pages/blueprint/_lib/items.ts";
import { CAPSTONE_STATUS } from "@/pages/blueprint/_lib/journey.ts";

type Capstone = FunctionReturnType<typeof api.journey.capstone.queue>[number];
type Status = Doc<"capstones">["status"];

const QUEUES: Status[] = ["submitted", "reviewed", "defence_scheduled", "changes_requested", "commissioned"];
const titleOf = (key: string) => BLUEPRINT_ITEMS.find((b) => b.key === key)?.title ?? key;

function Portfolio({ c }: { c: Capstone }) {
  return (
    <details className="rounded-lg bg-muted/60 p-3 text-sm">
      <summary className="cursor-pointer font-medium">Read the portfolio</summary>
      <div className="space-y-3 pt-3">
        {TRACKER.map((t) => (
          <div key={t.key}>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">{titleOf(t.key)}</p>
            <p className="whitespace-pre-wrap break-words">{c.items?.[t.key] || "Not filled"}</p>
          </div>
        ))}
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">12-month launch plan</p>
          <p className="whitespace-pre-wrap break-words">{c.launchPlan || "Not provided"}</p>
        </div>
        {c.note && (
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">Student note</p>
            <p className="whitespace-pre-wrap break-words">{c.note}</p>
          </div>
        )}
        {c.cleanSheetUrl && (
          <FileLink url={c.cleanSheetUrl} name={c.cleanSheetName ?? "Completed Clean Sheet"} fileName={c.cleanSheetName ?? undefined} className="inline-flex cursor-pointer items-center gap-1.5 font-medium text-primary hover:underline">
            <FileText className="size-4" /> {c.cleanSheetName ?? "Completed Clean Sheet"}
          </FileLink>
        )}
      </div>
    </details>
  );
}

function ReviewForm({ c }: { c: Capstone }) {
  const review = useMutation(api.journey.capstone.review);
  const [proofs, setProofs] = useState(PROOFS.map((_, i) => c.proofs?.[i] ?? { met: false, feedback: "" }));
  const [overall, setOverall] = useState(c.overallFeedback ?? "");
  const [decision, setDecision] = useState<"reviewed" | "changes_requested">("reviewed");
  const { run, pending } = useAction(() => review({ capstoneId: c._id, proofs, overallFeedback: overall, decision }), "Review saved");
  const patch = (i: number, p: Partial<(typeof proofs)[number]>) => setProofs((all) => all.map((x, j) => (j === i ? { ...x, ...p } : x)));
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold">The five proofs</p>
      {PROOFS.map((name, i) => (
        <div key={name} className="space-y-2 rounded-lg border border-border/70 p-3">
          <label className="flex cursor-pointer items-center justify-between gap-3 text-sm font-medium">
            {i + 1}. {name}
            <span className="flex items-center gap-2 text-xs text-muted-foreground">
              {proofs[i]!.met ? "Met" : "Not met"}
              <Switch checked={proofs[i]!.met} onCheckedChange={(met) => patch(i, { met })} />
            </span>
          </label>
          <Textarea rows={2} placeholder="Feedback on this proof" value={proofs[i]!.feedback} onChange={(e) => patch(i, { feedback: e.target.value })} />
        </div>
      ))}
      <Textarea rows={3} placeholder="Overall feedback" value={overall} onChange={(e) => setOverall(e.target.value)} />
      <ToggleGroup type="single" variant="outline" value={decision} onValueChange={(v) => v && setDecision(v as typeof decision)} className="flex-wrap">
        <ToggleGroupItem value="reviewed" className="cursor-pointer px-3">Ready for defence</ToggleGroupItem>
        <ToggleGroupItem value="changes_requested" className="cursor-pointer px-3">Request changes</ToggleGroupItem>
      </ToggleGroup>
      <Button onClick={() => run()} disabled={pending}>Save review</Button>
    </div>
  );
}

function DefenceForm({ c }: { c: Capstone }) {
  const schedule = useMutation(api.journey.capstone.scheduleDefence);
  const signOff = useMutation(api.journey.capstone.signOff);
  const [at, setAt] = useState(c.defenceAt ? format(new Date(c.defenceAt), "yyyy-MM-dd'T'HH:mm") : "");
  const [url, setUrl] = useState(c.defenceUrl ?? "");
  // datetime-local is the lecturer's local time; convert to a UTC instant before saving.
  const sched = useAction(() => schedule({ capstoneId: c._id, at: at ? new Date(at).toISOString() : "", url }), "Defence scheduled");
  const sign = useAction(() => signOff({ capstoneId: c._id }), "Student commissioned");
  return (
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
        <Input type="datetime-local" aria-label="Defence date and time" value={at} onChange={(e) => setAt(e.target.value)} />
        <Input placeholder="https://meet.example.com/defence" value={url} onChange={(e) => setUrl(e.target.value)} />
        <Button variant="secondary" onClick={() => sched.run()} disabled={sched.pending || !at}>
          <CalendarClock className="size-4" /> {c.defenceAt ? "Reschedule" : "Schedule defence"}
        </Button>
      </div>
      {c.status === "defence_scheduled" && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button disabled={sign.pending}><GraduationCap className="size-4" /> Sign off and commission</Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Commission {c.studentName}?</AlertDialogTitle>
              <AlertDialogDescription>This marks the student Commissioned and issues their certificate. Only do this after the defence.</AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancel</AlertDialogCancel>
              <AlertDialogAction onClick={() => sign.run()}>Sign off</AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
    </div>
  );
}

function CapstoneCard({ c }: { c: Capstone }) {
  return (
    <li className="space-y-4 rounded-xl border border-border/70 bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{c.studentName}</p>
        <Badge variant="secondary">{CAPSTONE_STATUS[c.status]}</Badge>
      </div>
      {c.defenceAt && <p className="text-sm text-muted-foreground">Defence: {format(new Date(c.defenceAt), "EEEE d MMMM yyyy, HH:mm")}</p>}
      <Portfolio c={c} />
      {(c.status === "submitted" || c.status === "reviewed") && <ReviewForm c={c} />}
      {(c.status === "reviewed" || c.status === "defence_scheduled") && <DefenceForm c={c} />}
      {c.status === "commissioned" && c.certificateCode && (
        <p className="flex items-center gap-1.5 text-sm"><Award className="size-4 text-primary" /> Certificate {c.certificateCode}</p>
      )}
    </li>
  );
}

export default function CapstonePanel() {
  const [status, setStatus] = useState<Status>("submitted");
  const rows = useQuery(api.journey.capstone.queue, { status });
  return (
    <div className="space-y-4">
      <ToggleGroup type="single" variant="outline" value={status} onValueChange={(v) => v && setStatus(v as Status)} className="flex-wrap justify-start">
        {QUEUES.map((s) => <ToggleGroupItem key={s} value={s} className="cursor-pointer px-3">{CAPSTONE_STATUS[s]}</ToggleGroupItem>)}
      </ToggleGroup>
      {rows === undefined ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
      ) : rows.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><GraduationCap /></EmptyMedia>
            <EmptyTitle>No portfolios here</EmptyTitle>
            <EmptyDescription>Final portfolios from course 4.4 appear here when students submit them.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="space-y-3">{rows.map((c) => <CapstoneCard key={c._id} c={c} />)}</ul>
      )}
    </div>
  );
}
