import { useRef, useState } from "react";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { useMutation, useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { Award, CalendarClock, CheckCircle2, Circle, FileUp, Send } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useAction, errorMessage } from "@/hooks/use-action.ts";
import { PROOFS } from "@/convex/lib/journey.ts";
import { uploadFile } from "@/lib/upload-file.ts";
import { CAPSTONE_STATUS } from "../_lib/journey.ts";

function Check({ ok, children }: { ok: boolean; children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2 text-sm">
      {ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-chart-2" /> : <Circle className="mt-0.5 size-4 shrink-0 text-muted-foreground" />}
      <span>{children}</span>
    </li>
  );
}

export default function CapstoneView({ onOpenTracker }: { onOpenTracker: () => void }) {
  const data = useQuery(api.journey.capstone.mine, {});
  const getUrl = useMutation(api.journey.capstone.generateUploadUrl);
  const saveSheet = useMutation(api.journey.capstone.saveCleanSheet);
  const submit = useMutation(api.journey.capstone.submit);
  const [note, setNote] = useState("");
  const [uploading, setUploading] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const { run, pending } = useAction(() => submit({ note }), "Portfolio submitted");

  if (data === undefined) return <Skeleton className="h-60 w-full" />;
  if (data === null) return null;
  const { capstone: c, checklist: list } = data;
  const status = c?.status ?? "draft";
  const editable = status === "draft" || status === "changes_requested";

  const upload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    try {
      const storageId = await uploadFile(() => getUrl(), file);
      await saveSheet({ storageId, fileName: file.name });
      toast.success("Clean Sheet uploaded");
    } catch (e) {
      toast.error(e instanceof Error && !("data" in e) ? e.message : errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-sidebar p-4 text-sidebar-foreground">
        <div>
          <p className="text-xs uppercase tracking-widest opacity-80">Course 4.4 · Blueprint Defence</p>
          <p className="font-serif text-2xl font-semibold">Blueprint Defence</p>
        </div>
        <Badge variant="secondary">{CAPSTONE_STATUS[status]}</Badge>
      </div>

      {status === "commissioned" && (
        <div className="space-y-2 rounded-2xl border-4 border-double border-accent bg-card p-6 text-center">
          <Award className="mx-auto size-10 text-primary" />
          <p className="font-serif text-3xl font-semibold">Commissioned</p>
          <p className="text-sm text-muted-foreground">Signed off by {c?.reviewerName}. Your certificate is ready.</p>
          <Button asChild><Link to="/results">View my certificate</Link></Button>
        </div>
      )}

      {status !== "commissioned" && (
        <div className="space-y-2 rounded-2xl border bg-card p-5 text-sm">
          <p className="font-semibold">What the defence is</p>
          <p>Every student ends the School by presenting their Prophetic Blueprint to a panel in a live Zoom class. You present everything you have written, answer the panel's questions and receive their counsel. You can do it before or after your final exam, and you need it to graduate.</p>
          <ul className="list-disc space-y-1 pl-5">
            <li><span className="font-semibold">Dress your purpose.</span> Come dressed in a way that shows what you were born to do.</li>
            <li><span className="font-semibold">Bring all you have written:</span> your 13 blueprint items and your 12-month launch plan.</li>
            <li><span className="font-semibold">Keep it to 10 to 15 minutes,</span> following the order in lesson 4.4.2.</li>
          </ul>
        </div>
      )}

      {c?.defenceAt && status === "defence_scheduled" && (
        <div className="space-y-1 rounded-2xl border-2 border-primary/30 bg-card p-5">
          <p className="flex items-center gap-2 font-semibold"><CalendarClock className="size-5 text-primary" /> Your defence</p>
          <p>{new Date(c.defenceAt).toLocaleString([], { dateStyle: "full", timeStyle: "short" })}</p>
          {c.defenceUrl && <a href={c.defenceUrl} target="_blank" rel="noreferrer" className="text-primary underline">Join the Zoom class</a>}
          <p className="text-sm text-muted-foreground">Dress your purpose, have your blueprint open, and join a few minutes early.</p>
        </div>
      )}

      {c?.proofs && (
        <div className="space-y-3 rounded-2xl border bg-card p-5">
          <p className="font-semibold">Lecturer review: the five Proofs of Prophetic Destiny</p>
          <ol className="space-y-2">
            {PROOFS.map((p, i) => (
              <li key={p} className="rounded-xl bg-muted/60 p-3 text-sm">
                <p className="font-semibold">{i + 1}. {p} <span className={c.proofs![i]?.met ? "text-chart-2" : "text-destructive"}>· {c.proofs![i]?.met ? "Met" : "Not yet"}</span></p>
                <p className="text-muted-foreground">{c.proofs![i]?.feedback}</p>
              </li>
            ))}
          </ol>
          {c.overallFeedback && <p className="text-sm"><span className="font-semibold">Overall: </span>{c.overallFeedback}</p>}
        </div>
      )}

      {editable && (
        <div className="space-y-4 rounded-2xl border bg-card p-5">
          <p className="font-semibold">Your portfolio</p>
          <ul className="space-y-2">
            <Check ok={list.itemsFilled === list.itemsTotal}>
              All 13 blueprint items ({list.itemsFilled}/{list.itemsTotal}).{" "}
              <button type="button" className="text-primary underline" onClick={onOpenTracker}>Open the Studio</button>
            </Check>
            <Check ok={list.hasCleanSheet}>Completed Clean Sheet {c?.cleanSheetName && c.cleanSheetUrl && <FileLink url={c.cleanSheetUrl} name={c.cleanSheetName} fileName={c.cleanSheetName} className="cursor-pointer text-primary underline">({c.cleanSheetName})</FileLink>}</Check>
            <Check ok={list.hasLaunchPlan}>12-month launch plan, submitted in course 4.3</Check>
          </ul>
          <input ref={input} type="file" hidden accept=".pdf,.doc,.docx,.png,.jpg,.jpeg" onChange={(e) => { void upload(e.target.files?.[0]); e.target.value = ""; }} />
          <Button variant="secondary" onClick={() => input.current?.click()} disabled={uploading}>
            {uploading ? <Spinner /> : <FileUp />} {list.hasCleanSheet ? "Replace Clean Sheet" : "Upload completed Clean Sheet"}
          </Button>
          <Textarea rows={3} value={note} onChange={(e) => setNote(e.target.value)} placeholder="A note for your lecturer (optional)" />
          <Button onClick={() => void run()} disabled={pending}><Send /> Submit portfolio</Button>
        </div>
      )}
      {status === "submitted" && <p className="text-sm text-muted-foreground">Your lecturer is reviewing your portfolio against the five proofs. You will be notified.</p>}
    </div>
  );
}
