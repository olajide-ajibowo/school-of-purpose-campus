import { useRef, useState } from "react";
import { ArrowUp, FileText, Loader2, Mic, Paperclip, Square, Trash2, X, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { cn } from "@/lib/utils.ts";
import { MAX_MESSAGE_LENGTH } from "../_lib/stages.ts";
import { ACCEPT, useAttachments, type Draft } from "../_hooks/use-attachments.ts";
import { useVoiceRecorder } from "../_hooks/use-voice-recorder.ts";

export type OutgoingAttachment = { storageId: Id<"_storage">; name: string };

type Props = {
  // Resolves true when the message was accepted, so the box can be cleared.
  onSend: (text: string, attachments: OutgoingAttachment[]) => Promise<boolean>;
  disabled?: boolean;
  placeholder: string;
  variant?: "home" | "chat";
};

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;
const ext = (type: string) => (type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm");

function DraftChip({ d, onRemove }: { d: Draft; onRemove: () => void }) {
  return (
    <div className={cn("relative flex h-16 max-w-56 items-center gap-2 overflow-hidden rounded-xl border bg-muted/60 pr-8 text-left", d.kind === "image" ? "w-16 pr-0" : "pl-2", d.status === "error" && "border-destructive/50")}>
      {d.kind === "image" && d.previewUrl ? (
        <img src={d.previewUrl} alt={d.name} className="size-full object-cover" />
      ) : (
        <>
          <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {d.kind === "audio" ? <Mic className="size-4" /> : <FileText className="size-4" />}
          </span>
          <span className="min-w-0">
            <span className="block truncate text-xs font-medium">{d.kind === "audio" ? "Voice note" : d.name}</span>
            <span className={cn("block truncate text-[11px] text-muted-foreground", d.status === "error" && "text-destructive")}>
              {d.status === "error" ? d.error : d.status === "uploading" ? "Uploading..." : d.kind === "audio" ? clock(d.duration ?? 0) : `${Math.max(1, Math.round(d.size / 1024))} KB`}
            </span>
          </span>
        </>
      )}
      {d.status === "uploading" && <span className="absolute inset-0 flex items-center justify-center bg-background/50"><Loader2 className="size-4 animate-spin" /></span>}
      {d.status === "error" && d.kind === "image" && <span className="absolute inset-0 flex items-center justify-center bg-destructive/20" title={d.error}><AlertCircle className="size-5 text-destructive" /></span>}
      <button type="button" onClick={onRemove} aria-label={`Remove ${d.name}`} className="absolute right-1 top-1 flex size-5 cursor-pointer items-center justify-center rounded-full bg-background/90 text-foreground shadow hover:bg-background">
        <X className="size-3" />
      </button>
    </div>
  );
}

export default function Composer({ onSend, disabled, placeholder, variant = "chat" }: Props) {
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const files = useAttachments();
  const voice = useVoiceRecorder((blob, secs) => {
    const problem = files.add(blob, `voice-note.${ext(blob.type)}`, secs);
    if (problem) toast.error(problem);
  });
  const home = variant === "home";
  const recording = voice.state === "recording";
  const canSend = !disabled && !sending && !files.uploading && !files.hasErrors && (text.trim().length > 0 || files.ready.length > 0);

  const pick = (list: FileList | null) => {
    for (const f of Array.from(list ?? [])) {
      const problem = files.add(f, f.name);
      if (problem) { toast.error(problem); break; }
    }
    if (fileInput.current) fileInput.current.value = "";
  };

  const submit = async () => {
    if (!canSend) {
      if (files.hasErrors) toast.error("Remove the file that failed, then send again.");
      return;
    }
    setSending(true);
    const ok = await onSend(text.trim(), files.ready);
    setSending(false);
    if (ok) { setText(""); files.clear(); }
  };

  const iconBtn = "size-10 shrink-0 rounded-full text-muted-foreground hover:text-foreground";

  return (
    <div className={cn("space-y-2", home && "w-full rounded-3xl bg-card p-2 text-foreground shadow-lg")}>
      {files.drafts.length > 0 && (
        <div className="flex flex-wrap gap-2 px-1 pt-1">
          {files.drafts.map((d) => <DraftChip key={d.key} d={d} onRemove={() => files.remove(d.key)} />)}
        </div>
      )}
      {voice.error && (
        <p className="flex items-start gap-2 rounded-xl bg-destructive/10 px-3 py-2 text-left text-xs text-destructive">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span className="flex-1">{voice.error}</span>
          <button type="button" className="cursor-pointer font-medium underline" onClick={voice.clearError}>OK</button>
        </p>
      )}

      {recording ? (
        <div className="flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/5 p-1.5 pl-4" role="status" aria-live="polite">
          <span className="relative flex size-3"><span className="absolute inline-flex size-full animate-ping rounded-full bg-destructive opacity-60" /><span className="relative inline-flex size-3 rounded-full bg-destructive" /></span>
          <span className="flex-1 text-left text-sm font-medium tabular-nums">Recording {clock(voice.seconds)} <span className="font-normal text-muted-foreground">/ {clock(voice.maxSeconds)}</span></span>
          <Button size="icon" variant="ghost" className={iconBtn} onClick={voice.cancel} aria-label="Discard recording"><Trash2 className="size-4" /></Button>
          <Button size="icon" className="size-10 shrink-0 rounded-full" onClick={voice.stop} aria-label="Finish recording"><Square className="size-4 fill-current" /></Button>
        </div>
      ) : (
        <div className="flex items-end gap-1.5">
          <input ref={fileInput} type="file" accept={ACCEPT} multiple hidden onChange={(e) => pick(e.target.files)} />
          <Button size="icon" variant="ghost" className={iconBtn} disabled={disabled || files.full} onClick={() => fileInput.current?.click()} aria-label="Add image or document" title="Add image or document">
            <Paperclip className="size-5" />
          </Button>
          <Textarea
            rows={1}
            value={text}
            maxLength={MAX_MESSAGE_LENGTH}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void submit(); } }}
            onPaste={(e) => { if (e.clipboardData.files.length) { e.preventDefault(); pick(e.clipboardData.files); } }}
            placeholder={placeholder}
            aria-label="Your message"
            className={cn("max-h-32 min-h-11 resize-none", home ? "border-0 bg-transparent shadow-none focus-visible:ring-0" : "rounded-2xl")}
          />
          {text.trim() || files.drafts.length > 0 || !voice.supported ? (
            <Button size="icon" className="size-11 shrink-0 rounded-full" disabled={!canSend} onClick={() => void submit()} aria-label="Send">
              {sending || files.uploading ? <Loader2 className="size-5 animate-spin" /> : <ArrowUp className="size-5" />}
            </Button>
          ) : (
            <Button size="icon" className="size-11 shrink-0 rounded-full" disabled={disabled || voice.state === "asking" || files.full} onClick={() => void voice.start()} aria-label="Record a voice note" title="Record a voice note">
              {voice.state === "asking" ? <Loader2 className="size-5 animate-spin" /> : <Mic className="size-5" />}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
