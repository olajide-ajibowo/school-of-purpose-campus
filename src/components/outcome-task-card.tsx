import { useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { CheckCircle2, FileUp, Flag, Lock, Paperclip, Share2 } from "lucide-react";
import { toast } from "sonner";
import { format } from "date-fns";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage, useAction } from "@/hooks/use-action.ts";
import { OUTCOME_TASKS, type OutcomeTask } from "@/convex/lib/journey.ts";
import { uploadFile } from "@/lib/upload-file.ts";
import { BLUEPRINT_ITEMS } from "@/pages/blueprint/_lib/items.ts";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { fmtDateTime } from "@/lib/dates.ts";

type Submission = NonNullable<FunctionReturnType<typeof api.journey.outcomes.mine>>;
type SubmissionTask = Extract<OutcomeTask, { kind: "submission" }>;
const titleOf = (key: string) => BLUEPRINT_ITEMS.find((b) => b.key === key)?.title ?? key;

function SubmissionForm({ code, task, existing }: { code: string; task: SubmissionTask; existing: Submission | null }) {
  const save = useMutation(api.journey.outcomes.save);
  const getUrl = useMutation(api.journey.outcomes.generateUploadUrl);
  const share = useMutation(api.journey.outcomes.shareToCommunity);
  const [text, setText] = useState(existing?.text ?? "");
  const [shared, setShared] = useState(existing?.sharedWithLecturer ?? false);
  const [signedName, setSignedName] = useState(existing?.signedName ?? "");
  const [signedDate, setSignedDate] = useState(existing?.signedDate ?? format(new Date(), "yyyy-MM-dd"));
  const [partner, setPartner] = useState(existing?.partnerName ?? "");
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const base = { courseCode: code, text, sharedWithLecturer: shared, signedName, signedDate, partnerName: partner };
  const submit = useAction((final: boolean) => save({ ...base, submit: final }), undefined);
  const shareRun = useAction(() => share({ courseCode: code }), "Shared on Campus Square");

  const attach = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const fileId = await uploadFile(() => getUrl(), file);
      await save({ ...base, fileId, fileName: file.name, submit: false });
      toast.success("File attached");
    } catch (e) {
      toast.error(e instanceof Error && !("data" in e) ? e.message : errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const go = async (final: boolean) => {
    if (await submit.run(final)) toast.success(final ? "Submitted" : "Draft saved");
  };

  return (
    <div className="space-y-3">
      <p className="text-sm">{task.prompt}</p>
      {task.blueprintItems && (
        <p className="text-sm text-muted-foreground">
          This also feeds your <Link to="/blueprint" className="text-primary underline">{task.blueprintItems.map(titleOf).join(" and ")}</Link> in the Blueprint Tracker.
        </p>
      )}
      {task.routine && (
        <p className="text-sm text-muted-foreground">
          Then start the <Link to="/blueprint?tab=routine" className="text-primary underline">routine tracker</Link>: 28 daily check-ins, then weekly through week 12.
        </p>
      )}
      <Textarea rows={7} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write here..." aria-label={task.title} />
      {task.allowFile && (
        <div className="flex flex-wrap items-center gap-2">
          <input ref={input} type="file" hidden accept=".pdf,.doc,.docx,.png,.jpg,.jpeg,.txt" onChange={(e) => { void attach(e.target.files?.[0]); e.target.value = ""; }} />
          <Button size="sm" variant="secondary" onClick={() => input.current?.click()} disabled={uploading}>
            {uploading ? <Spinner /> : <FileUp />} {existing?.fileName ? "Replace file" : "Attach a file"}
          </Button>
          {existing?.fileName && existing.fileUrl && (
            <FileLink url={existing.fileUrl} name={existing.fileName} fileName={existing.fileName} className="flex cursor-pointer items-center gap-1 text-sm text-primary underline"><Paperclip className="size-3.5" />{existing.fileName}</FileLink>
          )}
        </div>
      )}
      {task.signed && (
        <div className="grid gap-2 rounded-xl bg-muted/60 p-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label htmlFor={`sign-${code}`}>Signed (full name)</Label>
            <Input id={`sign-${code}`} value={signedName} onChange={(e) => setSignedName(e.target.value)} placeholder="John Smith" />
          </div>
          <div className="space-y-1">
            <Label htmlFor={`date-${code}`}>Date</Label>
            <Input id={`date-${code}`} type="date" value={signedDate} onChange={(e) => setSignedDate(e.target.value)} />
          </div>
        </div>
      )}
      {task.partner && (
        <div className="space-y-1">
          <Label htmlFor={`partner-${code}`}>Accountability partner</Label>
          <Input id={`partner-${code}`} value={partner} onChange={(e) => setPartner(e.target.value)} placeholder="Jane Doe" />
        </div>
      )}
      {task.privacy === "lecturer_optional" && (
        <div className="flex items-start gap-3 rounded-xl bg-muted/60 p-3">
          <Switch id={`share-${code}`} checked={shared} onCheckedChange={setShared} />
          <Label htmlFor={`share-${code}`} className="flex-col items-start gap-0.5 font-normal">
            <span className="font-medium">Share with my lecturer</span>
            <span className="text-xs text-muted-foreground"><Lock className="mr-1 inline size-3" />Private by default. Only you can see this unless you switch it on.</span>
          </Label>
        </div>
      )}
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button onClick={() => void go(true)} disabled={submit.pending}>{existing?.submittedAt ? "Update submission" : "Submit"}</Button>
        <Button variant="ghost" onClick={() => void go(false)} disabled={submit.pending}>Save draft</Button>
        {task.privacy === "community_optional" && existing?.submittedAt && !existing.sharedPostId && (
          <Button variant="secondary" onClick={() => void shareRun.run()} disabled={shareRun.pending}><Share2 /> Share with the community</Button>
        )}
      </div>
      {task.privacy === "community_optional" && (
        <p className="text-xs text-muted-foreground">
          {existing?.sharedPostId ? "Shared on Campus Square." : "Private to you and your lecturer unless you choose to share it on Campus Square."}
        </p>
      )}
      {existing?.submittedAt && (
        <p className="flex items-center gap-1 text-xs text-muted-foreground"><CheckCircle2 className="size-3.5 text-chart-2" /> Submitted {fmtDateTime(existing.submittedAt)}</p>
      )}
      {existing?.feedback && (
        <p className="rounded-xl bg-secondary p-3 text-sm text-secondary-foreground"><span className="font-semibold">{existing.reviewerName ?? "Lecturer"}: </span>{existing.feedback}</p>
      )}
    </div>
  );
}

function SubmissionTaskBox({ code, task }: { code: string; task: SubmissionTask }) {
  const existing = useQuery(api.journey.outcomes.mine, { courseCode: code });
  if (existing === undefined) return <Skeleton className="h-40 w-full" />;
  return <SubmissionForm code={code} task={task} existing={existing} />;
}

export default function OutcomeTaskCard({ code, staff }: { code: string; staff: boolean }) {
  const task = OUTCOME_TASKS[code];
  if (!task) return null;
  return (
    <section className="space-y-3 rounded-2xl border-2 border-accent/60 bg-card p-5">
      <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-primary"><Flag className="size-3.5" /> Outcome task · {code}</p>
      <h2 className="text-xl font-semibold">{task.title}</h2>
      {task.kind === "blueprint" && (
        <>
          <p className="text-sm">Fill {task.items.map(titleOf).join(", ")} in your Blueprint Tracker.</p>
          <Button asChild size="sm"><Link to={`/blueprint#item-${task.items[0]}`}>Open my Blueprint Tracker</Link></Button>
        </>
      )}
      {task.kind === "capstone" && (
        <>
          <p className="text-sm">Submit your final portfolio: all 13 blueprint items, your completed Clean Sheet and your 12-month launch plan. Your lecturer reviews it against the five Proofs of Prophetic Destiny, then schedules your defence.</p>
          <Button asChild size="sm"><Link to="/blueprint?tab=capstone">Open my capstone</Link></Button>
        </>
      )}
      {task.kind === "submission" && (staff ? <p className="text-sm text-muted-foreground">{task.prompt} Student answers are in the Staff portal under Outcomes.</p> : <SubmissionTaskBox code={code} task={task} />)}
    </section>
  );
}
