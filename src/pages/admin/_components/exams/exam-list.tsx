import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { BarChart3, ClipboardList, Clock, HelpCircle, Lock, LockOpen, Trash2, Users } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";
import { EXAM_KINDS, EXAM_KIND_LIST, KIND_UI, type ExamKind } from "@/lib/exam-kinds.ts";

function Report({ examId }: { examId: Id<"exams"> }) {
  const r = useQuery(api.exams.staff.report, { examId });
  if (!r) return <Skeleton className="h-24" />;
  const stats = [
    { label: "Started", value: r.started },
    { label: "In progress", value: r.inProgress },
    { label: "Awaiting marking", value: r.awaitingMarking },
    { label: "Average", value: r.average === null ? "–" : `${r.average}%` },
    { label: "Pass rate", value: r.passRate === null ? "–" : `${r.passRate}%` },
  ];
  return (
    <div className="space-y-3 border-t pt-4">
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
        {stats.map((s) => (
          <div key={s.label} className="rounded-xl bg-muted/60 p-2.5">
            <p className="font-semibold">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.label}</p>
          </div>
        ))}
      </div>
      {r.students.length > 0 && (
        <ul className="space-y-1 text-sm">
          {r.students.map((s) => (
            <li key={s.attemptId} className="flex justify-between gap-2"><span className="truncate">{s.name}</span><span className={s.passed ? "font-semibold text-chart-2" : ""}>{s.score}%</span></li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function ExamList(_props: { isAdmin: boolean }) {
  const exams = useQuery(api.exams.staff.list, {});
  const setPublished = useMutation(api.exams.staff.setPublished);
  const remove = useMutation(api.exams.staff.remove);
  const [open, setOpen] = useState<Id<"exams"> | null>(null);
  const [filter, setFilter] = useState<ExamKind | "all">("all");
  const toggle = useAction((examId: Id<"exams">, published: boolean) => setPublished({ examId, published }));
  const del = useAction((examId: Id<"exams">) => remove({ examId }), "Deleted");

  if (exams === undefined) return <div className="space-y-3">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>;
  if (exams.length === 0) {
    return (
      <Empty className="rounded-2xl border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon"><ClipboardList /></EmptyMedia>
          <EmptyTitle>Nothing created yet</EmptyTitle>
          <EmptyDescription>Pick a course in "Questions and setup", select questions, then create class work, an assignment or a final exam.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  const shown = exams.filter((e) => filter === "all" || e.kind === filter);
  const count = (k: ExamKind) => exams.filter((e) => e.kind === k).length;

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-muted/60 p-3 text-sm text-muted-foreground">Everything stays hidden from students until you switch it on. Open class work and assignments during or after the class, and a final exam when it is exam time. Switch it off again to hide it.</p>
      <div className="flex flex-wrap gap-2">
        {(["all", ...EXAM_KIND_LIST] as const).map((k) => (
          <button
            key={k}
            type="button"
            onClick={() => setFilter(k)}
            className={cn("cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium transition-colors", filter === k ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/70")}
          >
            {k === "all" ? `All (${exams.length})` : `${EXAM_KINDS[k].plural} (${count(k)})`}
          </button>
        ))}
      </div>
      <div className="space-y-3">
        {shown.map((e) => {
          const ui = KIND_UI[e.kind];
          return (
            <div key={e._id} className={cn("rounded-2xl border bg-card p-4 shadow-[0_8px_24px_-14px_rgb(0_0_0/0.25)] transition-colors", e.published && "border-chart-2/60")}>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-xl", ui.tone)}><ui.icon className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{e.title}</p>
                    <Badge variant="secondary">{EXAM_KINDS[e.kind].label}</Badge>
                    {e.groupWork && <Badge variant="secondary" className="gap-1"><Users className="size-3" /> Group</Badge>}
                  </div>
                  <p className="truncate text-xs text-muted-foreground">{e.kind === "final" ? e.programmeTitle || e.course?.title : e.course?.title}</p>
                  <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1"><HelpCircle className="size-3" /> {e.questionIds.length} questions</span>
                    <span className="inline-flex items-center gap-1"><Clock className="size-3" /> {e.durationMin ? `${e.durationMin} min` : "No time limit"}</span>
                    <span>{`Pass ${e.passMark}% · ${e.maxAttempts} attempt${e.maxAttempts === 1 ? "" : "s"}`}</span>
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <label className={cn("flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-medium", e.published ? "bg-chart-2/15 text-foreground" : "bg-muted text-muted-foreground")}>
                    {e.published ? <LockOpen className="size-4 text-chart-2" /> : <Lock className="size-4" />}
                    {e.published ? "Open" : "Closed"}
                    <Switch checked={e.published} disabled={toggle.pending} aria-label={e.published ? "Close to students" : "Open to students"} onCheckedChange={(v) => void toggle.run(e._id, v)} />
                  </label>
                  <Button size="sm" variant="secondary" onClick={() => setOpen(open === e._id ? null : e._id)}><BarChart3 className="size-4" /> Results</Button>
                  {!e.hasAttempts && (
                    <Button size="icon" variant="ghost" aria-label="Delete" disabled={del.pending} onClick={() => void del.run(e._id)}><Trash2 className="size-4 text-destructive" /></Button>
                  )}
                </div>
              </div>
              {open === e._id && <div className="pt-4"><Report examId={e._id} /></div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}
