import { lazy, Suspense, useCallback, useState } from "react";
import { useMutation } from "convex/react";
import { ArrowRight, BookOpen, CheckCircle2, ChevronRight, Clock, Download, FileText, Maximize2 } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { lessonHasContent } from "@/convex/lib/lessons.ts";
import { Button } from "@/components/ui/button.tsx";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { kindInfo } from "@/lib/lesson-kinds.ts";

const PdfPages = lazy(() => import("@/components/file-viewer/pdf-pages.tsx"));

function Flowchart({ steps }: { steps: string[] }) {
  const [shown, setShown] = useState(1);
  return (
    <div className="space-y-3 rounded-xl bg-muted p-4">
      <div className="flex flex-wrap items-center gap-2">
        {steps.slice(0, shown).map((s, i) => (
          <div key={s + i} className="flex items-center gap-2">
            <span className="rounded-lg bg-primary px-3 py-1.5 text-sm font-medium text-primary-foreground">{s}</span>
            {i < shown - 1 && <ChevronRight className="size-4 text-muted-foreground" />}
          </div>
        ))}
      </div>
      {shown < steps.length && (
        <Button size="sm" variant="secondary" onClick={() => setShown(shown + 1)}>
          Next step
        </Button>
      )}
    </div>
  );
}

// Turns common video share links into embeddable players.
function embedUrl(url: string): string | null {
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vimeo = url.match(/vimeo\.com\/(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

const VIDEO_EXT = /\.(mp4|webm|mov|m4v)(\?|$)/i;
const AUDIO_EXT = /\.(mp3|m4a|wav|ogg|aac)(\?|$)/i;
const IMAGE_EXT = /\.(png|jpe?g|gif|webp|avif)(\?|$)/i;

function Media({ lesson }: { lesson: Doc<"lessons"> }) {
  const url = lesson.mediaUrl;
  if (!url) return null;
  const embed = embedUrl(url);
  if (embed) {
    return (
      <div className="aspect-video overflow-hidden rounded-xl bg-muted">
        <iframe src={embed} title={lesson.title} className="size-full" allow="accelerometer; encrypted-media; picture-in-picture; fullscreen" allowFullScreen />
      </div>
    );
  }
  // Uploaded files have no extension in their link, so fall back to the lesson type.
  if (VIDEO_EXT.test(url) || (lesson.kind === "video" && !AUDIO_EXT.test(url))) {
    return <video src={url} controls className="w-full rounded-xl bg-black" />;
  }
  if (AUDIO_EXT.test(url) || lesson.kind === "audio") return <audio src={url} controls className="w-full" />;
  if (IMAGE_EXT.test(url)) return <img src={url} alt="" className="w-full rounded-xl" />;
  return <NotesPdf lesson={lesson} />;
}

// Lesson notes, slides and worksheets: the PDF is shown right on the page, with buttons to open it
// full screen or save it. If it can't be drawn (not a PDF, or missing), a tap-to-open card is shown.
function NotesPdf({ lesson }: { lesson: Doc<"lessons"> }) {
  const url = lesson.mediaUrl!;
  const [failed, setFailed] = useState(false);
  const onError = useCallback(() => setFailed(true), []);
  const title = lesson.kind === "slides" ? "Slides" : lesson.kind === "worksheet" ? "Worksheet" : "Lesson notes";
  if (failed) return <FileCard lesson={lesson} />;
  return (
    <div className="overflow-hidden rounded-xl border border-border/70 bg-muted/40">
      <div className="flex flex-wrap items-center gap-2 border-b border-border/70 bg-card px-3 py-2">
        <span className="inline-flex items-center gap-2 text-sm font-semibold">
          <FileText className="size-4 text-primary" aria-hidden="true" /> {title} (PDF)
        </span>
        <span className="ml-auto flex gap-2">
          <FileLink url={url} name={lesson.title} kind="pdf" className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3 py-1.5 text-xs font-medium text-primary-foreground hover:opacity-90">
            <Maximize2 className="size-3.5" aria-hidden="true" /> Full screen
          </FileLink>
          <a href={url} download={`${lesson.title}.pdf`} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-3 py-1.5 text-xs font-medium hover:bg-muted">
            <Download className="size-3.5" aria-hidden="true" /> Download
          </a>
        </span>
      </div>
      <div className="max-h-[75vh] overflow-y-auto">
        <Suspense fallback={<div className="aspect-[1/1.414] w-full animate-pulse bg-muted" />}>
          <PdfPages url={url} zoom={1} onError={onError} />
        </Suspense>
      </div>
    </div>
  );
}

function FileCard({ lesson }: { lesson: Doc<"lessons"> }) {
  const url = lesson.mediaUrl!;
  const label = lesson.kind === "slides" ? "slides or document" : "lesson file";
  return (
    <FileLink
      url={url}
      name={lesson.title}
      className="flex cursor-pointer items-center gap-3 rounded-xl border bg-muted/50 p-4 transition-colors hover:bg-muted"
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><FileText className="size-5" /></span>
      <span className="min-w-0 flex-1">
        <span className="block truncate font-medium">{lesson.title}</span>
        <span className="block text-sm text-muted-foreground">Tap to read the {label} here</span>
      </span>
      <BookOpen className="size-5 shrink-0 text-primary" />
    </FileLink>
  );
}

// `compact` hides the title when the page already shows the lesson heading above.
export default function LessonView({ lesson, done, compact = false, onNext, nextLabel, onOpenNotes }: { lesson: Doc<"lessons">; done: boolean; compact?: boolean; onNext?: () => void; nextLabel?: string; onOpenNotes?: () => void }) {
  const mark = useMutation(api.academics.catalog.markLessonComplete);
  const { run, pending } = useAction(() => mark({ lessonId: lesson._id }), "Lesson completed");
  const info = kindInfo(lesson.kind);
  const hasText = lessonHasContent(lesson.body);
  const ready = hasText || Boolean(lesson.mediaUrl);
  return (
    <article className="space-y-5 rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
      {!compact && (
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-widest text-primary">
              <info.icon className="size-3.5" aria-hidden="true" /> {info.label}
            </p>
            <h2 className="text-balance text-xl font-semibold leading-snug sm:text-2xl">{lesson.title}</h2>
          </div>
          {done && <CheckCircle2 className="size-6 shrink-0 text-chart-2" aria-label="Completed" />}
        </div>
      )}
      {compact && done && (
        <p className="inline-flex items-center gap-1.5 text-sm font-medium text-chart-2">
          <CheckCircle2 className="size-4" aria-hidden="true" /> Completed
        </p>
      )}
      {!ready ? (
        <div className="flex items-center gap-3 rounded-xl bg-muted p-4 text-sm text-muted-foreground">
          <Clock className="size-5 shrink-0" aria-hidden="true" />
          Your lecturers are preparing this lesson. Check back soon.
        </div>
      ) : (
        <>
          <Media lesson={lesson} />
          {lesson.kind === "video" && onOpenNotes && (
            <button type="button" onClick={onOpenNotes} className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-primary/30 bg-primary/5 p-4 text-left transition-colors hover:bg-primary/10">
              <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground"><FileText className="size-5" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">Lesson notes (PDF)</span>
                <span className="block text-sm text-muted-foreground">Read, open full screen or download the notes for this lesson</span>
              </span>
              <ArrowRight className="size-5 shrink-0 text-primary" aria-hidden="true" />
            </button>
          )}
          {hasText && !(lesson.mediaUrl && lesson.kind !== "video") && <p className="max-w-prose whitespace-pre-wrap break-words text-base leading-7">{lesson.body}</p>}
          {lesson.kind === "flowchart" && lesson.steps && lesson.steps.length > 0 && <Flowchart steps={lesson.steps} />}
          {!done ? (
            <Button onClick={() => run()} disabled={pending}>
              Mark as complete
            </Button>
          ) : onNext ? (
            <Button onClick={onNext} className="bg-accent text-accent-foreground hover:bg-accent/90">
              Continue: {nextLabel ?? "next part"} <ArrowRight className="size-4" />
            </Button>
          ) : null}
        </>
      )}
    </article>
  );
}
