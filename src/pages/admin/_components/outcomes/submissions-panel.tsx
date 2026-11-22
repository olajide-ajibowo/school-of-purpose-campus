import { useState } from "react";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { useMutation, useQuery } from "convex/react";
import { format } from "date-fns";
import { FileText, Inbox } from "lucide-react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api.js";
import { OUTCOME_TASKS } from "@/convex/lib/journey.ts";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useAction } from "@/hooks/use-action.ts";

type Row = FunctionReturnType<typeof api.journey.outcomes.staffList>[number];

const SUBMISSION_CODES = Object.entries(OUTCOME_TASKS)
  .filter(([, t]) => t.kind === "submission")
  .map(([code, t]) => ({ code, title: t.title }));

function SubmissionRow({ s }: { s: Row }) {
  const give = useMutation(api.journey.outcomes.giveFeedback);
  const [feedback, setFeedback] = useState(s.feedback ?? "");
  const { run, pending } = useAction(() => give({ submissionId: s._id, feedback }), "Feedback sent");
  return (
    <li className="space-y-3 rounded-xl border border-border/70 bg-card p-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="font-semibold">{s.studentName}</p>
        {s.submittedAt && <p className="text-xs text-muted-foreground">Submitted {format(new Date(s.submittedAt), "d MMM yyyy, HH:mm")}</p>}
      </div>
      {s.text && <p className="max-h-64 overflow-y-auto whitespace-pre-wrap break-words rounded-lg bg-muted/60 p-3 text-sm leading-relaxed">{s.text}</p>}
      {s.fileUrl && (
        <FileLink url={s.fileUrl} name={s.fileName ?? "Attached file"} fileName={s.fileName ?? undefined} className="inline-flex cursor-pointer items-center gap-1.5 text-sm font-medium text-primary hover:underline">
          <FileText className="size-4" /> {s.fileName ?? "Attached file"}
        </FileLink>
      )}
      {(s.signedName || s.partnerName) && (
        <p className="text-sm text-muted-foreground">
          {s.signedName && <>Signed: {s.signedName}{s.signedDate ? `, ${s.signedDate}` : ""}. </>}
          {s.partnerName && <>Accountability partner: {s.partnerName}</>}
        </p>
      )}
      <div className="space-y-2">
        <Textarea placeholder="Write feedback for the student" value={feedback} onChange={(e) => setFeedback(e.target.value)} rows={3} />
        <Button size="sm" onClick={() => run()} disabled={pending || !feedback.trim()}>{s.feedback ? "Update feedback" : "Send feedback"}</Button>
      </div>
    </li>
  );
}

export default function SubmissionsPanel() {
  const [code, setCode] = useState(SUBMISSION_CODES[0]?.code ?? "1.1");
  const rows = useQuery(api.journey.outcomes.staffList, { courseCode: code });
  return (
    <div className="space-y-4">
      <Select value={code} onValueChange={setCode}>
        <SelectTrigger className="w-full sm:w-96" aria-label="Course"><SelectValue /></SelectTrigger>
        <SelectContent>
          {SUBMISSION_CODES.map((c) => <SelectItem key={c.code} value={c.code}>{c.code} · {c.title}</SelectItem>)}
        </SelectContent>
      </Select>
      {code === "2.2" && <p className="text-sm text-muted-foreground">This task is private. You only see answers the student chose to share with you.</p>}
      {rows === undefined ? (
        <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-28 w-full" />)}</div>
      ) : rows.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><Inbox /></EmptyMedia>
            <EmptyTitle>No submissions yet</EmptyTitle>
            <EmptyDescription>Student answers for this course will appear here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="space-y-3">{rows.map((s) => <SubmissionRow key={s._id} s={s} />)}</ul>
      )}
    </div>
  );
}
