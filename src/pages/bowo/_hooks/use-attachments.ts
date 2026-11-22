import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { errorMessage } from "@/hooks/use-action.ts";

export const MAX_ATTACHMENTS = 3;
const MB = 1024 * 1024;
export const ACCEPT = "image/png,image/jpeg,image/webp,image/gif,application/pdf,text/plain,.md,.txt";

export type DraftKind = "image" | "file" | "audio";

export type Draft = {
  key: string;
  name: string;
  kind: DraftKind;
  size: number;
  previewUrl: string | null;
  // Seconds, for voice notes.
  duration?: number;
  status: "uploading" | "ready" | "error";
  error?: string;
  storageId?: Id<"_storage">;
};

function kindOf(file: Blob): DraftKind | null {
  const t = file.type.split(";")[0]!.toLowerCase();
  if (/^image\/(png|jpe?g|webp|gif)$/.test(t)) return "image";
  if (t === "application/pdf" || t === "text/plain" || t === "text/markdown") return "file";
  if (t.startsWith("audio/") || t === "video/webm") return "audio";
  return null;
}

// Same limits as the server, checked first so the student gets an instant answer.
function precheck(kind: DraftKind | null, size: number): string | null {
  if (!kind) return "BOWO AI can read images, PDFs, text files and voice notes.";
  const max = kind === "audio" ? 20 * MB : 4 * MB;
  return size > max ? `${kind === "image" ? "Images" : kind === "file" ? "Documents" : "Voice notes"} must be under ${max / MB} MB.` : null;
}

export function useAttachments() {
  const getUrl = useMutation(api.bowo.attachments.generateUploadUrl);
  const claim = useMutation(api.bowo.attachments.claimUpload);
  const [drafts, setDrafts] = useState<Draft[]>([]);

  const patch = (key: string, p: Partial<Draft>) => setDrafts((ds) => ds.map((d) => (d.key === key ? { ...d, ...p } : d)));

  const upload = async (key: string, blob: Blob) => {
    try {
      const target = await getUrl({});
      const res = await fetch(target, { method: "POST", headers: { "Content-Type": blob.type || "application/octet-stream" }, body: blob });
      if (!res.ok) throw new Error("upload");
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
      await claim({ storageId });
      patch(key, { status: "ready", storageId });
    } catch (e) {
      patch(key, { status: "error", error: e instanceof Error && e.message === "upload" ? "Upload failed. Check your connection." : errorMessage(e) });
    }
  };

  // Returns an error to show, or null when the file was added.
  const add = (blob: Blob, name: string, duration?: number): string | null => {
    if (drafts.length >= MAX_ATTACHMENTS) return `You can share up to ${MAX_ATTACHMENTS} files with one message.`;
    const kind = kindOf(blob);
    const problem = precheck(kind, blob.size);
    if (problem || !kind) return problem;
    const key = crypto.randomUUID();
    const previewUrl = kind === "file" ? null : URL.createObjectURL(blob);
    setDrafts((ds) => [...ds, { key, name, kind, size: blob.size, previewUrl, duration, status: "uploading" }]);
    void upload(key, blob);
    return null;
  };

  const remove = (key: string) => setDrafts((ds) => {
    const d = ds.find((x) => x.key === key);
    if (d?.previewUrl) URL.revokeObjectURL(d.previewUrl);
    return ds.filter((x) => x.key !== key);
  });

  // Previews stay alive after sending: the message shows the stored copy, so only the local link is released.
  const clear = () => setDrafts((ds) => {
    ds.forEach((d) => d.previewUrl && URL.revokeObjectURL(d.previewUrl));
    return [];
  });

  const ready = drafts.filter((d) => d.status === "ready" && d.storageId).map((d) => ({ storageId: d.storageId!, name: d.name }));
  const uploading = drafts.some((d) => d.status === "uploading");
  const hasErrors = drafts.some((d) => d.status === "error");

  return { drafts, add, remove, clear, ready, uploading, hasErrors, full: drafts.length >= MAX_ATTACHMENTS };
}
