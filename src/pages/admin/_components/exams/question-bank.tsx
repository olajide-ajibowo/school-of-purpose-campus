import { useState } from "react";
import { useAction as useConvexAction, useMutation, useQuery } from "convex/react";
import { Bot, ChevronDown, ListChecks, Sparkles, Trash2, User } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";
import { EXAM_KINDS, TYPE_LABEL, type ExamKind } from "@/lib/exam-kinds.ts";
import QuestionForm from "./question-form.tsx";
import ExamBuilder from "./exam-builder.tsx";

const CARD = "rounded-2xl border border-foreground/10 bg-card p-5 shadow-[0_8px_24px_-14px_rgb(0_0_0/0.25)]";

export default function QuestionBank({ courseId, kind }: { courseId: Id<"courses">; kind: ExamKind }) {
  const bank = useQuery(api.exams.staff.bank, { courseId, kind });
  const remove = useMutation(api.exams.staff.removeQuestion);
  const generate = useConvexAction(api.exams.generate.generate);
  const [picked, setPicked] = useState<Id<"questionBank">[]>([]);
  const [showForm, setShowForm] = useState(false);
  const rule = EXAM_KINDS[kind];
  const gen = useAction(async () => {
    const r = await generate({ courseId, kind });
    return r;
  }, "New questions written from the course material");
  const del = useAction((id: Id<"questionBank">) => remove({ questionId: id }), "Question deleted");

  const all = bank ?? [];
  const allPicked = all.length > 0 && all.every((q) => picked.includes(q._id));

  return (
    <div className="grid gap-5 lg:grid-cols-[1fr_360px]">
      <div className="space-y-4">
        <div className={cn(CARD, "flex flex-col gap-4 sm:flex-row sm:items-center")}>
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Sparkles className="size-5" /></span>
          <div className="min-w-0 flex-1">
            <p className="font-semibold">Write questions from the course material</p>
            <p className="text-sm text-muted-foreground">
              Uses this {kind === "final" ? "programme's" : "course's"} lessons and the books in the Knowledge tab. Questions are asked directly, never "according to the book", and never repeat ones already here.
            </p>
          </div>
          <Button className="shrink-0" disabled={gen.pending} onClick={() => void gen.run()}>
            {gen.pending ? <><Spinner /> Writing...</> : <><Sparkles className="size-4" /> Write questions</>}
          </Button>
        </div>

        <details open={showForm} onToggle={(e) => setShowForm(e.currentTarget.open)} className={cn(CARD, "group")}>
          <summary className="flex cursor-pointer list-none items-center justify-between font-semibold">
            Write your own question
            <ChevronDown className="size-5 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <div className="pt-4"><QuestionForm courseId={courseId} kind={kind} /></div>
        </details>

        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-semibold">
            {bank === undefined ? "Questions" : `${all.length} question${all.length === 1 ? "" : "s"}`}
            <span className="font-normal text-muted-foreground">{` · ${picked.length} selected`}</span>
          </p>
          {all.length > 0 && (
            <Button size="sm" variant="ghost" onClick={() => setPicked(allPicked ? [] : all.map((q) => q._id))}>
              {allPicked ? "Clear selection" : "Select all"}
            </Button>
          )}
        </div>

        {bank === undefined ? (
          <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 rounded-xl" />)}</div>
        ) : all.length === 0 ? (
          <Empty className="rounded-2xl border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon"><ListChecks /></EmptyMedia>
              <EmptyTitle>No {rule.label.toLowerCase()} questions yet</EmptyTitle>
              <EmptyDescription>Let the question writer draft some from the material, or write your own above.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <ul className="space-y-2">
            {all.map((q, i) => {
              const on = picked.includes(q._id);
              return (
                <li key={q._id} className={cn("flex items-start gap-3 rounded-xl border bg-card p-3 transition-colors", on && "border-primary bg-primary/5")}>
                  <Checkbox className="mt-0.5" checked={on} aria-label="Select question" onCheckedChange={(c) => setPicked(c ? [...picked, q._id] : picked.filter((x) => x !== q._id))} />
                  <div className="min-w-0 flex-1 space-y-1.5">
                    <p className="break-words text-sm"><span className="text-muted-foreground">{i + 1}. </span>{q.prompt}</p>
                    {q.options.length > 0 && (
                      <p className="break-words text-xs text-muted-foreground">
                        {q.options.map((o, oi) => (q.correct.includes(String(oi)) ? `[${o}]` : o)).join("  ·  ")}
                      </p>
                    )}
                    {q.type === "short" && <p className="text-xs text-muted-foreground">Accepts: {q.correct.join(", ")}</p>}
                    <div className="flex flex-wrap gap-1.5">
                      <Badge variant="secondary">{TYPE_LABEL[q.type]}</Badge>
                      <Badge variant="secondary">{q.marks} mark{q.marks === 1 ? "" : "s"}</Badge>
                      <Badge variant="secondary" className="gap-1">{q.origin === "ai" ? <><Bot className="size-3" /> Drafted</> : <><User className="size-3" /> Lecturer</>}</Badge>
                      {kind === "final" && <Badge variant="secondary" className="max-w-56 truncate">{q.courseTitle}</Badge>}
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" aria-label="Delete question" disabled={del.pending} onClick={() => void del.run(q._id)}>
                    <Trash2 className="size-4 text-destructive" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="lg:sticky lg:top-24 lg:self-start">
        <ExamBuilder courseId={courseId} kind={kind} picked={picked} onCreated={() => setPicked([])} />
      </div>
    </div>
  );
}
