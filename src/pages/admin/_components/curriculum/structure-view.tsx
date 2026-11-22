import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Archive, BookMarked, ChevronRight, DatabaseBackup, FileText, Heart, Pencil, Video } from "lucide-react";
import { format } from "date-fns";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import LessonDetails from "@/components/lesson-details.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { levelName } from "@/lib/levels.ts";
import UnitDialog from "./unit-dialog.tsx";

type Book = Doc<"books">;

function UnitRow({ unit, books }: { unit: Doc<"units">; books: Book[] }) {
  const [open, setOpen] = useState(false);
  return (
    <li className="space-y-3 rounded-xl border bg-background p-3 sm:p-4">
      <div className="flex items-start gap-3">
        <span className="shrink-0 rounded-md bg-primary/10 px-2 py-0.5 font-mono text-xs font-semibold text-primary">{unit.code}</span>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="break-words font-medium leading-snug">{unit.title}</p>
          <div className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <Badge variant="secondary">{unit.status === "draft" ? "Draft" : "Published"}</Badge>
            <span className="inline-flex items-center gap-1"><Video className="size-3" aria-hidden="true" /> Video</span>
            <span className="inline-flex items-center gap-1"><FileText className="size-3" aria-hidden="true" /> {unit.worksheet ? "Worksheet" : "Reading"}</span>
          </div>
        </div>
        <Button size="sm" variant="ghost" onClick={() => setOpen(true)} aria-label={`Edit lesson ${unit.code}`}>
          <Pencil className="size-4" /> <span className="hidden sm:inline">Edit</span>
        </Button>
      </div>
      <LessonDetails unit={unit} books={books} showPending />
      {open && <UnitDialog unit={unit} open={open} onOpenChange={setOpen} />}
    </li>
  );
}

function BookLink({ book }: { book: Book }) {
  const setUrl = useMutation(api.academics.structure.setBookUrl);
  const [url, setUrlValue] = useState(book.url ?? "");
  const { run, pending } = useAction(() => setUrl({ bookId: book._id, url }), "Link saved");
  return (
    <form
      className="grid gap-2 sm:grid-cols-[minmax(0,14rem)_1fr_auto] sm:items-center"
      onSubmit={(e) => {
        e.preventDefault();
        void run();
      }}
    >
      <p className="min-w-0 text-sm"><em className="font-medium">{book.title}</em> <span className="font-mono text-xs text-muted-foreground">{book.abbr}</span></p>
      <Input type="url" placeholder="https://example.com/book" value={url} onChange={(e) => setUrlValue(e.target.value)} aria-label={`Link for ${book.title}`} />
      <Button type="submit" size="sm" variant="secondary" disabled={pending || url === (book.url ?? "")}>Save</Button>
    </form>
  );
}

function CourseChips({ courses, onOpen }: { courses: Doc<"courses">[]; onOpen: (id: Id<"courses">) => void }) {
  if (courses.length === 0) return <p className="text-sm text-muted-foreground">Nothing here.</p>;
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {courses.map((c) => (
        <li key={c._id}>
          <button type="button" onClick={() => onOpen(c._id)} className="flex w-full cursor-pointer items-center gap-2 rounded-lg border bg-background px-3 py-2 text-left text-sm hover:border-primary">
            <span className="min-w-0 flex-1 break-words">{c.title}</span>
            <ChevronRight className="size-4 shrink-0 text-primary" aria-hidden="true" />
          </button>
        </li>
      ))}
    </ul>
  );
}

// Stage 1 overview of the new 4-phase, 18-course, 73-lesson programme. Everything here is Draft and hidden from students.
export default function StructureView({ onOpenCourse }: { onOpenCourse: (id: Id<"courses">) => void }) {
  const data = useQuery(api.academics.structure.structure, {});
  if (data === undefined) {
    return <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-20 rounded-2xl" />)}</div>;
  }
  if (data.totals.units === 0) return <p className="text-sm text-muted-foreground">The new structure has not been created yet.</p>;
  const backup = data.backups[0];
  return (
    <div className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-3">
        {[
          { label: "Phases", value: data.phases.length },
          { label: "Courses", value: data.totals.courses },
          { label: "Lessons", value: data.totals.units },
        ].map((s) => (
          <div key={s.label} className="rounded-2xl border bg-card p-4">
            <p className="text-3xl font-semibold text-primary">{s.value}</p>
            <p className="text-sm text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>

      <Accordion type="multiple" className="space-y-4">
        {data.phases.map((phase) => (
          <section key={phase._id} className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-widest text-primary">Phase {phase.level / 100} · {levelName(phase.level)} · {phase.tagline}</p>
              <p className="text-sm text-muted-foreground">{phase.intro}</p>
            </div>
            {phase.courses.map((course) => (
              <AccordionItem key={course._id} value={course._id} className="rounded-xl border bg-muted/30 px-3 last:border-b sm:px-4">
                <AccordionTrigger className="cursor-pointer gap-3 hover:no-underline">
                  <div className="min-w-0 space-y-0.5 text-left">
                    <p className="font-semibold"><span className="font-mono text-primary">{course.code}</span> {course.title}</p>
                    <p className="text-xs font-normal text-muted-foreground">{course.units.length} lessons · {course.outcome}</p>
                  </div>
                </AccordionTrigger>
                <AccordionContent className="space-y-3">
                  <Button size="sm" variant="secondary" onClick={() => onOpenCourse(course._id)}>Open course content</Button>
                  <ol className="space-y-2">{course.units.map((u) => <UnitRow key={u._id} unit={u} books={data.books} />)}</ol>
                </AccordionContent>
              </AccordionItem>
            ))}
          </section>
        ))}
      </Accordion>

      <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
        <h3 className="flex items-center gap-2 text-lg font-semibold"><BookMarked className="size-5 text-primary" aria-hidden="true" /> Book links</h3>
        <p className="text-sm text-muted-foreground">Students see each book's full name. Add a link and it becomes clickable.</p>
        <div className="space-y-3">{data.books.map((b) => <BookLink key={b._id} book={b} />)}</div>
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
        <h3 className="flex items-center gap-2 text-lg font-semibold"><Heart className="size-5 text-primary" aria-hidden="true" /> Electives</h3>
        <CourseChips courses={data.electives} onOpen={onOpenCourse} />
      </section>

      <section className="space-y-3 rounded-2xl border border-dashed p-4 sm:p-5">
        <h3 className="flex items-center gap-2 text-lg font-semibold"><Archive className="size-5 text-muted-foreground" aria-hidden="true" /> Archive</h3>
        <p className="text-sm text-muted-foreground">Kept safe and hidden from students. Nothing is deleted.</p>
        {data.archive.programmes.map((p) => <p key={p._id} className="text-sm">Programme: <span className="font-medium">{p.title}</span></p>)}
        {data.archive.courses.length > 0 && <CourseChips courses={data.archive.courses} onOpen={onOpenCourse} />}
      </section>

      {backup && (
        <section className="flex gap-3 rounded-2xl border bg-secondary/50 p-4 text-sm sm:p-5">
          <DatabaseBackup className="size-5 shrink-0 text-secondary-foreground" aria-hidden="true" />
          <div className="min-w-0 space-y-1">
            <p className="font-semibold">Backup saved {format(new Date(backup.createdAt), "d MMM yyyy, HH:mm")}</p>
            <p className="break-words text-muted-foreground">
              {Object.entries(backup.counts).map(([k, n]) => `${n} ${k.replace(/([A-Z])/g, " $1").toLowerCase()}`).join(" · ")}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
