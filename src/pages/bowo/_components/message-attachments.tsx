import { FileText, Mic } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { cn } from "@/lib/utils.ts";

type Attachment = NonNullable<Doc<"bowoMessages">["attachments"]>[number] & { url: string | null };

// Shows what the student shared, in their own bubble colour.
export default function MessageAttachments({ items, mine }: { items: Attachment[]; mine: boolean }) {
  return (
    <div className={cn("flex flex-col gap-2", mine ? "items-end" : "items-start")}>
      {items.map((a) => {
        if (!a.url) return <p key={a.storageId} className="text-xs text-muted-foreground">This file is no longer available.</p>;
        if (a.kind === "image") {
          return (
            <FileLink key={a.storageId} url={a.url} name={a.name} kind="image" className="block cursor-pointer overflow-hidden rounded-2xl border">
              <img src={a.url} alt={a.name} loading="lazy" className="max-h-64 max-w-full object-cover sm:max-w-xs" />
            </FileLink>
          );
        }
        if (a.kind === "audio") {
          return (
            <div key={a.storageId} className={cn("w-72 max-w-full space-y-1.5 rounded-2xl p-2.5 text-left", mine ? "bg-primary/10" : "bg-muted")}>
              <p className="flex items-center gap-1.5 text-xs font-medium text-muted-foreground"><Mic className="size-3.5" /> Voice note</p>
              <audio controls preload="metadata" src={a.url} className="h-9 w-full" />
              {a.transcript && <p className="text-xs italic leading-relaxed text-muted-foreground">"{a.transcript}"</p>}
            </div>
          );
        }
        const isPdf = a.contentType === "application/pdf";
        return (
          <FileLink key={a.storageId} url={a.url} name={a.name} kind={isPdf ? "pdf" : "text"} className="flex max-w-64 cursor-pointer items-center gap-2 rounded-2xl border bg-card p-2.5 text-left hover:bg-muted">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary"><FileText className="size-4" /></span>
            <span className="min-w-0">
              <span className="block truncate text-sm font-medium">{a.name}</span>
              <span className="block text-xs text-muted-foreground">{isPdf ? "PDF" : "Text"} · {Math.max(1, Math.round(a.size / 1024))} KB</span>
            </span>
          </FileLink>
        );
      })}
    </div>
  );
}
