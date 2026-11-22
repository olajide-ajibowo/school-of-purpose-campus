import { useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { BLUEPRINT_ITEMS } from "@/pages/blueprint/_lib/items.ts";
import { PenLine } from "lucide-react";
import StaffEmpty from "./staff-empty.tsx";

function errorText(e: unknown): string {
  return e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong";
}

type Decision = "approved" | "changes_requested" | "rejected";

function ReviewCard({ blueprintId, studentName, items }: { blueprintId: Id<"blueprints">; studentName: string; items: Record<string, string> }) {
  const review = useMutation(api.blueprint.review);
  const start = useMutation(api.blueprint.startReview);
  const [feedback, setFeedback] = useState("");
  const decide = async (decision: Decision) => {
    try {
      await review({ blueprintId, decision, feedback });
      toast.success("Review saved");
    } catch (e) {
      toast.error(errorText(e));
    }
  };
  return (
    <details
      className="space-y-3 rounded-2xl border border-foreground/10 bg-card/60 p-5 backdrop-blur-xl"
      onToggle={(e) => { if (e.currentTarget.open) void start({ blueprintId }); }}
    >
      <summary className="cursor-pointer font-semibold">{studentName}</summary>
      <div className="mt-3 space-y-3">
        {BLUEPRINT_ITEMS.map((b) => (
          <div key={b.key}>
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">{b.title}</p>
            <p className="whitespace-pre-wrap text-sm">{items[b.key]?.trim() || "Not provided"}</p>
          </div>
        ))}
        <Textarea value={feedback} onChange={(e) => setFeedback(e.target.value)} placeholder="Feedback for the student (required unless approving)" />
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => decide("approved")}>Approve</Button>
          <Button variant="secondary" onClick={() => decide("changes_requested")}>Request changes</Button>
          <Button variant="destructive" onClick={() => decide("rejected")}>Reject</Button>
        </div>
      </div>
    </details>
  );
}

function AssetUploader({ kind, label, url }: { kind: "signature" | "stamp"; label: string; url: string | null }) {
  const getUrl = useMutation(api.blueprint.generateAssetUploadUrl);
  const save = useMutation(api.blueprint.saveAsset);
  const input = useRef<HTMLInputElement>(null);
  const upload = async (file: File) => {
    try {
      const target = await getUrl({});
      const res = await fetch(target, { method: "POST", headers: { "Content-Type": file.type }, body: file });
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
      await save({ kind, storageId });
      toast.success(`${label} saved`);
    } catch (e) {
      toast.error(errorText(e));
    }
  };
  return (
    <div className="space-y-2 rounded-2xl border border-foreground/10 bg-card/60 p-5 backdrop-blur-xl">
      <p className="font-semibold">{label}</p>
      {url ? <img src={url} alt={label} className="h-20 rounded bg-white p-1" /> : <p className="text-sm text-muted-foreground">Not set yet.</p>}
      <input ref={input} type="file" accept="image/png" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) void upload(f); }} />
      <Button variant="secondary" onClick={() => input.current?.click()}>Upload PNG</Button>
    </div>
  );
}

export default function BlueprintsTab() {
  const queue = useQuery(api.blueprint.queue, {});
  const assets = useQuery(api.blueprint.myAssets, {});
  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Blueprints to review</h2>
        {queue === undefined ? (
          <Skeleton className="h-20 w-full" />
        ) : queue.length === 0 ? (
          <StaffEmpty icon={PenLine} title="No Blueprints waiting" description="Submitted Blueprints appear here for review and approval." />
        ) : (
          queue.map(({ blueprint, studentName }) => (
            <ReviewCard key={blueprint._id} blueprintId={blueprint._id} studentName={studentName} items={blueprint.items} />
          ))
        )}
      </section>
      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Signature and school stamp</h2>
        <p className="text-sm text-muted-foreground">Your signature is only placed on a document at the moment you approve it.</p>
        {assets && (
          <div className="grid gap-3 sm:grid-cols-2">
            <AssetUploader kind="signature" label="My signature" url={assets.signatureUrl} />
            {assets.canSetStamp && <AssetUploader kind="stamp" label="Official school stamp" url={assets.stampUrl} />}
          </div>
        )}
      </section>
    </div>
  );
}
