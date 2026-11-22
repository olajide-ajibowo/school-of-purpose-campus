import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { PenLine } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useAction } from "@/hooks/use-action.ts";

export default function EssayMarking() {
  const rows = useQuery(api.exams.attempts.awaitingMarking, {});
  const mark = useMutation(api.exams.attempts.markEssay);
  const [vals, setVals] = useState<Record<string, { marks: string; feedback: string }>>({});
  const save = useAction(
    (args: Parameters<typeof mark>[0]) => mark(args),
    "Marks saved",
  );
  if (rows === undefined) return <Skeleton className="h-32 rounded-2xl" />;
  const essays = rows.flatMap((r) => r.essays.map((e) => ({ ...e, attemptId: r.attemptId, student: r.student, examTitle: r.examTitle })));
  if (essays.length === 0) {
    return (
      <Empty className="rounded-2xl border border-dashed">
        <EmptyHeader>
          <EmptyMedia variant="icon"><PenLine /></EmptyMedia>
          <EmptyTitle>All caught up</EmptyTitle>
          <EmptyDescription>Essays and assignments waiting to be marked will appear here.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <div className="space-y-3">
      {essays.map((e) => {
        const key = e.attemptId + e.questionId;
        const v = vals[key] ?? { marks: "", feedback: "" };
        const set = (patch: Partial<typeof v>) => setVals({ ...vals, [key]: { ...v, ...patch } });
        return (
          <div key={key} className="space-y-3 rounded-2xl border bg-card p-5 shadow-[0_8px_24px_-14px_rgb(0_0_0/0.25)]">
            <div>
              <p className="font-semibold">{e.student}</p>
              <p className="text-xs text-muted-foreground">{e.examTitle}</p>
            </div>
            <p className="text-sm font-medium">{e.prompt}</p>
            <p className="max-h-80 overflow-auto whitespace-pre-wrap break-words rounded-xl bg-muted/60 p-4 text-sm leading-relaxed">{e.answer}</p>
            <Textarea rows={2} placeholder="Feedback for the student (optional)" value={v.feedback} onChange={(ev) => set({ feedback: ev.target.value })} />
            <div className="flex items-center gap-2">
              <Input className="w-28" type="number" min={0} max={e.max} placeholder={`out of ${e.max}`} value={v.marks} onChange={(ev) => set({ marks: ev.target.value })} aria-label="Marks" />
              <Button disabled={v.marks === "" || save.pending} onClick={() => void save.run({ attemptId: e.attemptId, questionId: e.questionId, marks: Number(v.marks), feedback: v.feedback || undefined })}>
                Save marks
              </Button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
