import { useState, type ReactNode } from "react";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { useMutation } from "convex/react";
import { Link2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { LESSON_PLACEHOLDER } from "@/convex/lib/lessons.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { errorMessage } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";
import { LESSON_KINDS, kindInfo, type LessonKind } from "@/lib/lesson-kinds.ts";

type Props = {
  courseId: Id<"courses">;
  lesson?: Doc<"lessons">;
  open: boolean;
  onOpenChange: (open: boolean) => void;
};

const MAX_UPLOAD_MB = 200;

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

// Mounted fresh for each lesson (keyed by the parent), so initial state always matches the lesson.
export default function LessonDialog({ courseId, lesson, open, onOpenChange }: Props) {
  const create = useMutation(api.academics.catalog.createLesson);
  const update = useMutation(api.academics.catalog.updateLesson);
  const getUploadUrl = useMutation(api.academics.catalog.generateLessonUploadUrl);
  const toFileUrl = useMutation(api.academics.catalog.lessonFileUrl);

  const [title, setTitle] = useState(lesson?.title ?? "");
  const [kind, setKind] = useState<LessonKind>(lesson?.kind ?? "reading");
  // Hide the seeded placeholder so the admin starts with an empty box.
  const [body, setBody] = useState(lesson && lesson.body !== LESSON_PLACEHOLDER ? lesson.body : "");
  const [mediaUrl, setMediaUrl] = useState(lesson?.mediaUrl ?? "");
  const [linkDraft, setLinkDraft] = useState("");
  const [steps, setSteps] = useState((lesson?.steps ?? []).join("\n"));
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const info = kindInfo(kind);

  const uploadFile = async (file: File) => {
    if (file.size > MAX_UPLOAD_MB * 1024 * 1024) {
      toast.error(`Files must be under ${MAX_UPLOAD_MB} MB`);
      return;
    }
    setUploading(true);
    try {
      const target = await getUploadUrl({});
      const res = await fetch(target, { method: "POST", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file });
      if (!res.ok) throw new Error("Upload failed");
      const { storageId } = (await res.json()) as { storageId: Id<"_storage"> };
      setMediaUrl(await toFileUrl({ storageId }));
      toast.success("File uploaded");
    } catch (e) {
      toast.error(e instanceof Error && e.message === "Upload failed" ? "Upload failed. Check your connection and try again." : errorMessage(e));
    } finally {
      setUploading(false);
    }
  };

  const save = async () => {
    const cleanSteps = steps.split("\n").map((s) => s.trim()).filter(Boolean);
    const link = (mediaUrl || linkDraft).trim();
    if (!title.trim()) return toast.error("Give the lesson a title");
    if (!body.trim() && !link) return toast.error("Add some lesson content or a file");
    if (link && !/^https?:\/\//i.test(link)) return toast.error("Links must start with http:// or https://");
    if (info.media === "required" && !link) return toast.error(`A ${info.label.toLowerCase()} lesson needs a file or link`);
    if (kind === "flowchart" && cleanSteps.length < 2) return toast.error("Add at least two steps, one per line");
    setSaving(true);
    try {
      const fields = {
        title: title.trim(),
        kind,
        body: body.trim(),
        mediaUrl: link || undefined,
        steps: kind === "flowchart" ? cleanSteps : undefined,
      };
      if (lesson) await update({ lessonId: lesson._id, ...fields });
      else await create({ courseId, ...fields });
      toast.success(lesson ? "Lesson saved" : "Lesson added");
      onOpenChange(false);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{lesson ? "Edit lesson" : "Add a lesson"}</DialogTitle>
          <DialogDescription>Students see this as soon as you save.</DialogDescription>
        </DialogHeader>

        <div className="space-y-5">
          <Field label="Lesson title">
            <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What is purpose?" maxLength={120} />
          </Field>

          <Field label="Lesson type" hint={info.hint}>
            <div role="radiogroup" aria-label="Lesson type" className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LESSON_KINDS.map((k) => (
                <button
                  key={k.value}
                  type="button"
                  role="radio"
                  aria-checked={kind === k.value}
                  onClick={() => setKind(k.value)}
                  className={cn(
                    "flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-3 text-center text-xs font-medium transition-colors",
                    kind === k.value ? "border-primary bg-primary/10 text-primary" : "border-border hover:border-primary/40 hover:bg-muted",
                  )}
                >
                  <k.icon className="size-5" aria-hidden="true" />
                  {k.label}
                </button>
              ))}
            </div>
          </Field>

          <Field label="Lesson content" hint="Write or paste the teaching. Line breaks are kept exactly as you type them.">
            <Textarea
              value={body}
              onChange={(e) => setBody(e.target.value)}
              rows={10}
              placeholder="Type or paste what students should read in this lesson..."
              className="min-h-56 text-[15px] leading-relaxed"
            />
          </Field>

          {kind === "flowchart" && (
            <Field label="Steps" hint="One step per line. Students reveal them one at a time.">
              <Textarea value={steps} onChange={(e) => setSteps(e.target.value)} rows={4} placeholder={"Purpose\nCalling\nAssignment"} />
            </Field>
          )}

          <Field
            label={info.media === "required" ? "File or link" : "File or link (optional)"}
            hint="Upload a video, audio, PDF or slides, or paste a link (for example a YouTube or Google Drive link)."
          >
            {mediaUrl ? (
              <div className="flex items-center gap-2 rounded-xl border bg-muted/50 p-2 pl-3 text-sm">
                <Link2 className="size-4 shrink-0 text-primary" aria-hidden="true" />
                <FileLink url={mediaUrl} name="Lesson file" className="min-w-0 flex-1 cursor-pointer truncate text-primary underline">{mediaUrl}</FileLink>
                <Button type="button" size="icon" variant="ghost" aria-label="Remove file or link" onClick={() => setMediaUrl("")}>
                  <X className="size-4" />
                </Button>
              </div>
            ) : (
              <div className="flex flex-col gap-2 sm:flex-row">
                <Button type="button" variant="secondary" disabled={uploading} asChild>
                  <label className="cursor-pointer">
                    {uploading ? <Spinner /> : <Upload className="size-4" />}
                    {uploading ? "Uploading..." : "Upload a file"}
                    <input
                      type="file"
                      className="sr-only"
                      accept="video/*,audio/*,application/pdf,image/*,.ppt,.pptx,.doc,.docx"
                      disabled={uploading}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        e.target.value = "";
                        if (file) void uploadFile(file);
                      }}
                    />
                  </label>
                </Button>
                <Input
                  placeholder="Or paste a link (https://...)"
                  value={linkDraft}
                  onChange={(e) => setLinkDraft(e.target.value)}
                  onBlur={() => { if (linkDraft.trim()) { setMediaUrl(linkDraft.trim()); setLinkDraft(""); } }}
                />
              </div>
            )}
          </Field>
        </div>

        <DialogFooter className="gap-2 sm:gap-0">
          <Button type="button" variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="button" onClick={save} disabled={saving || uploading}>
            {saving && <Spinner />}
            {lesson ? "Save lesson" : "Add lesson"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
