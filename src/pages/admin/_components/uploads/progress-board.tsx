import { useState } from "react";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { useMutation } from "convex/react";
import { Check, Eye, EyeOff, FileText, Film, Paperclip, Rocket, X } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";
import type { Board } from "./_lib/use-uploader.ts";

type Course = Board["courses"][number];
type Unit = Course["units"][number];

const isComplete = (u: Unit) => u.files.video && u.files.noteText && u.files.notePdf;

function Tick({ on, label, icon: Icon }: { on: boolean; label: string; icon: typeof Film }) {
  return (
    <span
      title={`${label}: ${on ? "uploaded" : "missing"}`}
      className={cn(
        "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium",
        on ? "bg-secondary text-secondary-foreground" : "bg-destructive/10 text-destructive",
      )}
    >
      <Icon className="size-3" />
      {on ? <Check className="size-3" /> : <X className="size-3" />}
      <span className="sr-only sm:not-sr-only">{label}</span>
    </span>
  );
}

function LessonRow({ unit }: { unit: Unit }) {
  const setPublished = useMutation(api.academics.uploads.setLessonPublished);
  const { run, pending } = useAction((published: boolean) => setPublished({ unitId: unit._id, published }));
  const published = unit.status === "published";
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 py-2.5">
      <span className="w-12 font-mono text-sm text-muted-foreground">{unit.code}</span>
      <span className="min-w-0 flex-1 basis-40 truncate text-sm font-medium">
        {unit.title}
        {unit.worksheet && <Badge variant="secondary" className="ml-2">Worksheet</Badge>}
      </span>
      <div className="flex gap-1">
        <Tick on={unit.files.video} label="Video" icon={Film} />
        <Tick on={unit.files.noteText} label="Text" icon={FileText} />
        <Tick on={unit.files.notePdf} label="PDF" icon={FileText} />
      </div>
      <Button
        size="sm"
        variant={published ? "secondary" : "ghost"}
        disabled={pending}
        onClick={() => void run(!published)}
        className="w-28"
      >
        {published ? <><Eye /> Published</> : <><EyeOff /> Draft</>}
      </Button>
    </div>
  );
}

function CourseCard({ course, missingOnly }: { course: Course; missingOnly: boolean }) {
  const publish = useMutation(api.academics.uploads.publishCourse);
  const { run, pending } = useAction((id: Id<"courses">) => publish({ courseId: id }), `Course ${course.code} published`);
  const units = missingOnly ? course.units.filter((u) => !isComplete(u)) : course.units;
  const done = course.units.filter(isComplete).length;
  const allPublished = !course.draft && course.units.every((u) => u.status === "published");
  if (missingOnly && !units.length && course.resources.every((r) => r.fileName)) return null;
  return (
    <Card className="gap-3">
      <CardHeader className="flex flex-row flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <CardTitle className="text-lg">{course.code} {course.title}</CardTitle>
          <p className="text-sm text-muted-foreground">{done} of {course.units.length} lessons complete · {course.draft ? "Course is Draft" : "Course is live"}</p>
        </div>
        <Button size="sm" disabled={pending || allPublished} onClick={() => void run(course._id)}>
          <Rocket /> {allPublished ? "All published" : "Publish course"}
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="divide-y">{units.map((u) => <LessonRow key={u._id} unit={u} />)}</div>
        {course.resources.length > 0 && (
          <div className="space-y-1.5 rounded-lg bg-muted/60 p-3">
            <p className="flex items-center gap-1 text-sm font-semibold"><Paperclip className="size-4" /> Course resources</p>
            {course.resources.map((r) => (
              <div key={r.slot} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                <span>{r.label}</span>
                {r.fileName && r.url ? (
                  <span className="flex min-w-0 items-center gap-2">
                    <FileLink url={r.url} name={r.label} fileName={r.fileName} className="cursor-pointer truncate text-primary underline">{r.fileName}</FileLink>
                    <Badge variant={r.status === "published" ? "secondary" : "default"}>{r.status === "published" ? "Published" : "Draft"}</Badge>
                  </span>
                ) : (
                  <span className="text-destructive">Missing · {course.code}-resource-{r.slot}.pdf</span>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default function ProgressBoard({ board }: { board: Board }) {
  const [missingOnly, setMissingOnly] = useState(false);
  const all = board.courses.flatMap((c) => c.units);
  const complete = all.filter(isComplete).length;
  const published = all.filter((u) => u.status === "published").length;
  const phases = [...new Set(board.courses.map((c) => c.code.split(".")[0]!))];

  if (!board.courses.length) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><FileText /></EmptyMedia>
          <EmptyTitle>No coded lessons yet</EmptyTitle>
          <EmptyDescription>Lessons need codes like 1.1.1 to appear here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-xl bg-sidebar p-4 text-sidebar-foreground sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="font-serif text-3xl font-semibold">{complete} of {all.length} complete</p>
          <p className="text-sm opacity-80">Video, text notes and PDF notes all uploaded · {published} published</p>
        </div>
        <div className="flex items-center gap-2">
          <Switch id="missing-only" checked={missingOnly} onCheckedChange={setMissingOnly} />
          <Label htmlFor="missing-only">Show only missing files</Label>
        </div>
      </div>
      {phases.map((phase) => (
        <div key={phase} className="space-y-3">
          {board.courses.filter((c) => c.code.split(".")[0] === phase).map((c) => <CourseCard key={c._id} course={c} missingOnly={missingOnly} />)}
        </div>
      ))}
    </div>
  );
}
