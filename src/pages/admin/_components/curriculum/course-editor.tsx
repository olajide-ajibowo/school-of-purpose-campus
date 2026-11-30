import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { ArrowDown, ArrowLeft, ArrowUp, ExternalLink, Eye, EyeOff, Pencil, Plus, Settings2, Trash2, Paperclip } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { lessonHasContent } from "@/convex/lib/lessons.ts";
import { Button } from "@/components/ui/button.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { levelName } from "@/lib/levels.ts";
import { kindInfo } from "@/lib/lesson-kinds.ts";
import { cn } from "@/lib/utils.ts";
import LessonDialog from "./lesson-dialog.tsx";
import CourseDetailsDialog from "./course-details-dialog.tsx";
import AssessmentForm from "./assessment-form.tsx";

type Editing = { mode: "new" } | { mode: "edit"; lesson: Doc<"lessons"> } | null;

function LessonRow({ lesson, index, total, onEdit, onDelete }: {
  lesson: Doc<"lessons">;
  index: number;
  total: number;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const move = useMutation(api.academics.catalog.moveLesson);
  const moving = useAction((direction: "up" | "down") => move({ lessonId: lesson._id, direction }));
  const setPreview = useMutation(api.academics.pricing.setLessonPreview);
  const previewing = useAction((on: boolean) => setPreview({ lessonId: lesson._id, isPreview: on }), lesson.isPreview ? "No longer a free preview" : "Now a free preview for anyone signed in");
  const info = kindInfo(lesson.kind);
  const ready = lessonHasContent(lesson.body) || Boolean(lesson.mediaUrl);
  return (
    <li className="group flex items-center gap-3 rounded-2xl border border-foreground/10 bg-card p-3 shadow-[0_1px_2px_rgb(0_0_0/0.05)] transition-colors hover:border-primary/40 sm:p-4">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary font-serif text-sm font-semibold text-primary">{index + 1}</span>
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 cursor-pointer text-left">
        <p className="truncate font-semibold group-hover:text-primary">{lesson.title}</p>
        <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1"><info.icon className="size-3.5" aria-hidden="true" />{info.label}</span>
          {lesson.mediaUrl && <span className="inline-flex items-center gap-1"><Paperclip className="size-3.5" aria-hidden="true" />File attached</span>}
          {lesson.isPreview && <Badge className="h-5 bg-accent/30 px-2 text-[11px] text-accent-foreground hover:bg-accent/30">Preview</Badge>}
          {ready ? (
            <Badge variant="secondary" className="h-5 px-2 text-[11px]">Ready</Badge>
          ) : (
            <Badge className="h-5 bg-amber-100 px-2 text-[11px] text-amber-900 hover:bg-amber-100 dark:bg-amber-400/15 dark:text-amber-200 dark:hover:bg-amber-400/15">Needs content</Badge>
          )}
        </div>
      </button>
      <div className="flex shrink-0 items-center">
        <Button
          size="icon"
          variant="ghost"
          aria-label={lesson.isPreview ? "Stop offering as a free preview" : "Offer as a free preview"}
          title={lesson.isPreview ? "Free preview: on" : "Free preview: off"}
          className={cn(lesson.isPreview && "text-primary")}
          disabled={previewing.pending}
          onClick={() => previewing.run(!lesson.isPreview)}
        >
          {lesson.isPreview ? <Eye className="size-4" /> : <EyeOff className="size-4" />}
        </Button>
        <Button size="icon" variant="ghost" aria-label="Move up" disabled={index === 0 || moving.pending} onClick={() => moving.run("up")}>
          <ArrowUp className="size-4" />
        </Button>
        <Button size="icon" variant="ghost" aria-label="Move down" disabled={index === total - 1 || moving.pending} onClick={() => moving.run("down")}>
          <ArrowDown className="size-4" />
        </Button>
        <Button size="icon" variant="ghost" aria-label="Edit lesson" onClick={onEdit} className="hidden sm:inline-flex">
          <Pencil className="size-4" />
        </Button>
        <Button size="icon" variant="ghost" aria-label="Delete lesson" onClick={onDelete} className="text-destructive hover:text-destructive">
          <Trash2 className="size-4" />
        </Button>
      </div>
    </li>
  );
}

export default function CourseEditor({ courseId, onBack }: { courseId: Id<"courses">; onBack: () => void }) {
  const data = useQuery(api.academics.catalog.getCourse, { courseId });
  const remove = useMutation(api.academics.catalog.deleteLesson);
  const [editing, setEditing] = useState<Editing>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);
  const [toDelete, setToDelete] = useState<Doc<"lessons"> | null>(null);
  const deleting = useAction((lessonId: Id<"lessons">) => remove({ lessonId }), "Lesson deleted");

  const back = (
    <button type="button" onClick={onBack} className="inline-flex cursor-pointer items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
      <ArrowLeft className="size-4" /> All courses
    </button>
  );

  if (data === undefined) {
    return (
      <div className="space-y-4">
        {back}
        <Skeleton className="h-28 w-full rounded-2xl" />
        {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full rounded-2xl" />)}
      </div>
    );
  }
  if (data === null || data.locked) return <div className="space-y-4">{back}<p className="text-muted-foreground">This course could not be found.</p></div>;

  const { course, lessons } = data;
  return (
    <div className="space-y-6">
      {back}

      <header className="brand-surface relative overflow-hidden rounded-3xl bg-primary p-6 text-primary-foreground shadow-lg sm:p-8">
        <div className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-accent/30 blur-3xl" aria-hidden="true" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">{levelName(course.level)} · Level {course.level}</p>
            <h2 className="text-balance text-2xl font-semibold sm:text-3xl">{course.title}</h2>
            <p className="max-w-2xl text-sm text-primary-foreground/80">{course.outcome}</p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => setDetailsOpen(true)}><Settings2 className="size-4" /> Course details</Button>
            <Button variant="secondary" size="sm" asChild>
              <Link to={`/learn/${course._id}`} target="_blank"><Eye className="size-4" /> Preview as student <ExternalLink className="size-3" /></Link>
            </Button>
          </div>
        </div>
      </header>

      <section className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="text-xl font-semibold">Lessons</h3>
            <p className="text-sm text-muted-foreground">Click a lesson to write or change its content. Students study them in this order.</p>
          </div>
          {lessons.length > 0 && <Button onClick={() => setEditing({ mode: "new" })}><Plus className="size-4" /> Add lesson</Button>}
        </div>

        {lessons.length === 0 ? (
          <Empty className="rounded-2xl border bg-card">
            <EmptyHeader>
              <EmptyMedia variant="icon"><Plus /></EmptyMedia>
              <EmptyTitle>No lessons yet</EmptyTitle>
              <EmptyDescription>Add the first lesson so students can start this course.</EmptyDescription>
            </EmptyHeader>
            <EmptyContent><Button onClick={() => setEditing({ mode: "new" })}>Add the first lesson</Button></EmptyContent>
          </Empty>
        ) : (
          <ol className="space-y-2">
            {lessons.map((l, i) => (
              <LessonRow
                key={l._id}
                lesson={l}
                index={i}
                total={lessons.length}
                onEdit={() => setEditing({ mode: "edit", lesson: l })}
                onDelete={() => setToDelete(l)}
              />
            ))}
          </ol>
        )}
      </section>

      <details className="group rounded-2xl border bg-card p-5">
        <summary className="cursor-pointer list-none font-semibold">
          <span className="group-open:hidden">+ </span><span className="hidden group-open:inline">− </span>
          Add a course assignment or quiz
        </summary>
        <div className="pt-4"><AssessmentForm courseId={course._id} /></div>
      </details>

      {editing && (
        <LessonDialog
          key={editing.mode === "edit" ? editing.lesson._id : "new"}
          courseId={course._id}
          lesson={editing.mode === "edit" ? editing.lesson : undefined}
          open
          onOpenChange={(o) => { if (!o) setEditing(null); }}
        />
      )}
      {detailsOpen && <CourseDetailsDialog course={course} onClose={() => setDetailsOpen(false)} />}

      <AlertDialog open={toDelete !== null} onOpenChange={(o) => { if (!o) setToDelete(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{toDelete?.title}"?</AlertDialogTitle>
            <AlertDialogDescription>Students will no longer see this lesson. This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-white hover:bg-destructive/90"
              onClick={() => { if (toDelete) void deleting.run(toDelete._id); setToDelete(null); }}
            >
              Delete lesson
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
