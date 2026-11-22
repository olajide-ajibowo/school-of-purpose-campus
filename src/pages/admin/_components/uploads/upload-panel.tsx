import { useRef, useState } from "react";
import { AlertTriangle, CheckCircle2, FileUp, RotateCcw, Trash2, UploadCloud } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { KIND_LABEL, RESOURCE_SLOTS } from "@/convex/lib/uploadNames.ts";
import { cn } from "@/lib/utils.ts";
import { formatSize, type QueueItem, type useUploader } from "./_lib/use-uploader.ts";


function describe(it: QueueItem) {
  const p = it.parsed;
  if (!p.ok) return p.code ? `${p.code} · ?` : "Unknown";
  return p.kind === "resource" ? `${p.code} · ${RESOURCE_SLOTS[p.slot].label}` : `${p.code} · ${KIND_LABEL[p.kind]}`;
}

function StatusCell({ it, onRetry }: { it: QueueItem; onRetry: () => void }) {
  if (it.status === "done") return <span className="flex items-center gap-1 text-sm text-secondary-foreground"><CheckCircle2 className="size-4" /> Saved as Draft</span>;
  if (it.status === "failed") {
    return (
      <div className="space-y-1">
        <p className="text-sm text-destructive">{it.error}</p>
        <Button size="sm" variant="secondary" onClick={onRetry}><RotateCcw /> Retry this file</Button>
      </div>
    );
  }
  if (it.status === "uploading" || it.status === "saving") {
    return (
      <div className="space-y-1">
        <Progress value={it.progress} className="h-2" />
        <p className="text-xs text-muted-foreground">{it.status === "saving" ? "Saving..." : `${it.progress}%`}</p>
      </div>
    );
  }
  if (it.flags.length) {
    return (
      <ul className="space-y-0.5">
        {it.flags.map((f) => (
          <li key={f} className="flex gap-1 text-sm text-destructive"><AlertTriangle className="mt-0.5 size-3.5 shrink-0" />{f}</li>
        ))}
      </ul>
    );
  }
  return it.replaces ? <Badge variant="secondary">Replaces current file</Badge> : <Badge>New</Badge>;
}

type Uploader = ReturnType<typeof useUploader>;

export default function UploadPanel({ uploader }: { uploader: Uploader }) {
  const { items, reading, running, addFiles, remove, clear, confirm, retry } = uploader;
  const inputRef = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const ready = items.filter((it) => it.status === "ready" && !it.flags.length).length;
  const flagged = items.filter((it) => it.status === "ready" && it.flags.length).length;

  const take = (list: FileList | null) => {
    if (!list?.length) return;
    addFiles(Array.from(list)).catch((e: unknown) => toast.error(e instanceof Error ? e.message : "Could not read files"));
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2"><FileUp className="size-5" /> Add files</CardTitle>
        <CardDescription>
          Name files like <code>1.1.1-video.mp4</code>, <code>1.1.1-note.pdf</code> or <code>1.2-resource-clean-sheet.pdf</code>. Nothing is saved until you press Confirm.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          onDragOver={(e) => { e.preventDefault(); setOver(true); }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}
          className={cn(
            "flex w-full flex-col items-center gap-2 rounded-xl border-2 border-dashed px-4 py-8 text-center transition-colors",
            over ? "border-primary bg-primary/5" : "border-border hover:bg-muted/50",
          )}
        >
          {reading ? <Spinner /> : <UploadCloud className="size-8 text-primary" />}
          <span className="font-medium">{reading ? "Reading files..." : "Tap to choose files, or drop them here"}</span>
          <span className="text-sm text-muted-foreground">Videos, notes, resources or a ZIP of them. Large videos (500 MB+) are fine.</span>
        </button>
        <input ref={inputRef} type="file" multiple hidden onChange={(e) => { take(e.target.files); e.target.value = ""; }} />

        {items.length > 0 && (
          <>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <Badge>{ready} ready</Badge>
              {flagged > 0 && <Badge variant="destructive">{flagged} need fixing</Badge>}
              <span className="text-muted-foreground">Flagged files are skipped. Rename and add them again.</span>
            </div>
            <div className="divide-y rounded-lg border">
              {items.map((it) => (
                <div key={it.id} className={cn("grid gap-2 p-3 sm:grid-cols-[1fr_10rem_14rem_auto] sm:items-center", it.flags.length && it.status === "ready" && "bg-destructive/5")}>
                  <div className="min-w-0">
                    <p className="truncate font-mono text-sm">{it.file.name}</p>
                    <p className="text-xs text-muted-foreground">{formatSize(it.file.size)}</p>
                  </div>
                  <p className="text-sm font-medium">{describe(it)}</p>
                  <StatusCell it={it} onRetry={() => void retry(it.id)} />
                  <div className="flex justify-end">
                    {(it.status === "ready" || it.status === "failed") && (
                      <Button size="icon" variant="ghost" aria-label="Remove" onClick={() => remove(it.id)}><Trash2 /></Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
            <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={clear} disabled={running}>Clear list</Button>
              <Button onClick={() => void confirm()} disabled={!ready || running}>
                {running ? <Spinner /> : <CheckCircle2 />} Confirm and upload {ready || ""}
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
