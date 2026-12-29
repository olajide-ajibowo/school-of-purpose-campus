import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "convex/react";
import { Sparkles, ArrowLeft, ArrowRight, ChevronDown, Eye, FileText, ListTree, Lock, MessageCircle, Paperclip } from "lucide-react";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { RESOURCE_SLOTS, type ResourceSlot } from "@/convex/lib/uploadNames.ts";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { levelName } from "@/lib/levels.ts";
import LessonDetails from "@/components/lesson-details.tsx";
import OutcomeTaskCard from "@/components/outcome-task-card.tsx";
import LessonView from "../_components/lesson-view.tsx";
import Assessments from "../_components/assessments.tsx";
import CourseExams from "../_components/course-exams.tsx";
import LockCallout, { LockBadge } from "@/components/payments/lock-callout.tsx";
import CourseOutline, { type OutlineGroup } from "./_components/course-outline.tsx";
import PartTabs from "./_components/part-tabs.tsx";
import { partLabel } from "./_lib/parts.ts";

const slotLabel = (slot: string) => (slot in RESOURCE_SLOTS ? RESOURCE_SLOTS[slot as ResourceSlot].label : slot);

type Lesson = Doc<"lessons">;

// Label for the previous/next buttons: the part name inside the same lesson, otherwise the lesson title.
function stepLabel(target: Lesson, current: Lesson, groups: OutlineGroup[]): string {
  const group = groups.find((g) => g.items.includes(target));
  if (!group?.title) return target.title;
  return target.unitId === current.unitId ? partLabel(target, group.title) : group.title;
}

export default function CoursePage() {
  const { courseId } = useParams();
  const data = useQuery(api.academics.catalog.getCourse, { courseId: courseId as Id<"courses"> });
  const [activeId, setActiveId] = useState<string | null>(null);
  const [outlineOpen, setOutlineOpen] = useState(false);

  if (data === undefined) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <div className="grid gap-6 md:grid-cols-[300px_1fr]">
          <Skeleton className="h-96 w-full" />
          <Skeleton className="h-96 w-full" />
        </div>
      </div>
    );
  }
  if (data === null) return <p>Course not found.</p>;
  if (data.locked) {
    return (
      <div className="mx-auto max-w-md space-y-4 py-16">
        <p className="text-center text-lg font-semibold">{data.course.title}</p>
        <LockCallout kind={data.lockKind} reason={data.lockReason} centred />
      </div>
    );
  }
  const { course, lessons, completedLessonIds, units, books, staff, resources, lockedLessonIds, paywalledLessonIds, lockReason, lockKind } = data;
  const done = new Set<string>(completedLessonIds);
  const locked = new Set<string>([...lockedLessonIds, ...paywalledLessonIds]);
  const paywalled = new Set<string>(paywalledLessonIds);
  const active = lessons.find((l) => l._id === activeId) ?? lessons.find((l) => !done.has(l._id)) ?? lessons[0];
  const activeIndex = active ? lessons.indexOf(active) : -1;
  const prev = activeIndex > 0 ? lessons[activeIndex - 1] : undefined;
  const next = activeIndex >= 0 && activeIndex < lessons.length - 1 ? lessons[activeIndex + 1] : undefined;
  const pct = lessons.length ? Math.round((done.size / lessons.length) * 100) : 0;
  const activeUnit = units.find((u) => u._id === active?.unitId);
  // Coded courses group their video and notes items under each lesson code.
  const groups: OutlineGroup[] = units.length
    ? units.map((u) => ({ key: u._id, code: u.code, title: u.title, items: lessons.filter((l) => l.unitId === u._id) }))
    : [{ key: "all", code: null, title: null, items: lessons }];
  const activeGroup = groups.find((g) => active && g.items.includes(active));
  // The notes part of the same lesson, so the video can point straight to its PDF.
  const notesPart = activeGroup?.items.find((l) => l.kind === "reading" && l.mediaUrl && !locked.has(l._id) && !paywalled.has(l._id));
  const unitIndex = activeUnit ? units.indexOf(activeUnit) : -1;
  // Count whole lessons (all parts finished) so the header matches the outline.
  const total = units.length ? groups.length : lessons.length;
  const finished = units.length ? groups.filter((g) => g.items.length > 0 && g.items.every((l) => done.has(l._id))).length : done.size;

  const select = (id: string) => {
    setActiveId(id);
    setOutlineOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  return (
    <div className="space-y-6">
      <Link to="/learn" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> All courses
      </Link>

      <header className="space-y-4 rounded-2xl border border-border/70 bg-card p-5 shadow-sm sm:p-6">
        {lockReason && (
          <div className="flex flex-wrap items-center gap-2 rounded-xl bg-primary/5 px-3 py-2.5 text-sm text-foreground/80">
            <Eye className="size-4 shrink-0 text-primary" aria-hidden="true" />
            <span className="flex-1">You can open the lessons marked Preview.</span>
            {lockKind && <LockBadge kind={lockKind} />}
          </div>
        )}
        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">{levelName(course.level)}</p>
          <h1 className="text-balance text-2xl font-semibold leading-tight sm:text-3xl">{course.title}</h1>
          {course.outcome && <p className="max-w-2xl leading-relaxed text-muted-foreground">{course.outcome}</p>}
        </div>
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="w-full max-w-sm space-y-1.5">
            <div className="flex justify-between text-xs font-medium text-muted-foreground">
              <span>{finished} of {total} lessons completed</span>
              <span>{pct}%</span>
            </div>
            <Progress value={pct} className="h-2" />
          </div>
          <div className="flex flex-col items-start gap-2 sm:items-end">
            <Link to={`/bowo?q=${encodeURIComponent(`Help me understand and apply what I am learning in "${course.title}"${activeUnit?.title ? `, especially the lesson "${activeUnit.title}"` : ""}.`)}`} className="inline-flex items-center gap-1.5 rounded-full bg-primary px-3.5 py-1.5 text-sm font-medium text-primary-foreground hover:opacity-90">
              <Sparkles className="size-4" /> Ask BOWO about this lesson
            </Link>
            <Link to="/messages?new=1" className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline">
              <MessageCircle className="size-4" /> Ask a lecturer about this course
            </Link>
          </div>
        </div>
      </header>

      <div className="grid items-start gap-6 md:grid-cols-[300px_1fr]">
        <aside className="space-y-4 md:sticky md:top-20 md:max-h-[calc(100vh-6rem)] md:overflow-y-auto">
          <div className="rounded-2xl border border-border/70 bg-card p-2 shadow-sm">
            {/* On phones the outline folds away so the lesson is visible first. */}
            <button
              onClick={() => setOutlineOpen((o) => !o)}
              className="flex w-full cursor-pointer items-center gap-2 rounded-lg px-2.5 py-2 text-left md:hidden"
              aria-expanded={outlineOpen}
            >
              <ListTree className="size-4 shrink-0 text-primary" />
              <span className="min-w-0 flex-1 truncate text-sm font-medium">{activeUnit?.title ?? active?.title ?? course.title}</span>
              {unitIndex >= 0 && <span className="text-xs text-muted-foreground">{unitIndex + 1} of {units.length}</span>}
              <ChevronDown className={cn("size-4 shrink-0 transition-transform", outlineOpen && "rotate-180")} />
            </button>
            <nav className={cn("pt-2 md:block md:pt-0", !outlineOpen && "hidden")}>
              <CourseOutline groups={groups} activeId={active?._id} done={done} locked={locked} onSelect={select} />
            </nav>
          </div>
          {resources.length > 0 && (
            <div className="space-y-1 rounded-2xl border border-border/70 bg-card p-3 shadow-sm">
              <p className="flex items-center gap-1.5 px-1 pb-1 text-xs font-semibold uppercase tracking-widest text-primary"><Paperclip className="size-3.5" /> Course resources</p>
              {resources.map((r) => (
                <FileLink key={r._id} url={r.url} name={slotLabel(r.slot)} fileName={r.fileName} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm hover:bg-muted">
                  <FileText className="size-4 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1 break-words">{slotLabel(r.slot)}</span>
                  {r.status === "draft" && <span className="text-xs text-muted-foreground">Draft</span>}
                </FileLink>
              ))}
            </div>
          )}
        </aside>

        <div className="min-w-0 space-y-5">
          {activeUnit && (
            <div className="space-y-2">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                Lesson {unitIndex + 1} of {units.length} <span className="font-mono normal-case tracking-normal">· {activeUnit.code}</span>
              </p>
              <h2 className="text-balance text-2xl font-semibold leading-tight sm:text-3xl">{activeUnit.title}</h2>
              {activeUnit.learn && <p className="max-w-prose leading-relaxed text-muted-foreground">{activeUnit.learn}</p>}
            </div>
          )}
          {active && activeGroup?.title && (
            <PartTabs parts={activeGroup.items} unitTitle={activeGroup.title} activeId={active._id} done={done} locked={locked} onSelect={(id) => setActiveId(id)} />
          )}
          {active && paywalled.has(active._id) ? (
            <LockCallout kind={lockKind ?? "pay"} reason={lockReason ?? "This lesson is locked."} />
          ) : active && locked.has(active._id) ? (
            <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-card p-6 text-sm text-muted-foreground">
              <Lock className="size-5 shrink-0" aria-hidden="true" />
              Finish the earlier lessons first to open this one.
            </div>
          ) : active ? (
            <LessonView key={active._id} lesson={active} done={done.has(active._id)} compact={Boolean(activeUnit)} onNext={next ? () => select(next._id) : undefined} nextLabel={next ? stepLabel(next, active, groups) : undefined} onOpenNotes={notesPart ? () => select(notesPart._id) : undefined} />
          ) : (
            <p className="text-muted-foreground">No lessons yet.</p>
          )}
          {activeUnit && <LessonDetails unit={activeUnit} books={books} showPending={staff} hideLearn />}
          {active && (prev || next) && (
            <div className="flex items-center justify-between gap-3 border-t border-border/70 pt-4">
              {prev ? (
                <Button variant="ghost" onClick={() => select(prev._id)} className="min-w-0 max-w-[48%] justify-start">
                  <ArrowLeft className="size-4 shrink-0" /> <span className="truncate">{stepLabel(prev, active, groups)}</span>
                </Button>
              ) : <span />}
              {next && (
                <Button variant="secondary" onClick={() => select(next._id)} className="min-w-0 max-w-[48%] justify-end">
                  <span className="truncate">{stepLabel(next, active, groups)}</span> <ArrowRight className="size-4 shrink-0" />
                </Button>
              )}
            </div>
          )}
          {course.code && <OutcomeTaskCard code={course.code} staff={staff} />}
          <CourseExams courseId={course._id} />
          <Assessments courseId={course._id} />
        </div>
      </div>
    </div>
  );
}
