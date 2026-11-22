import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ClipboardCheck } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useAction } from "@/hooks/use-action.ts";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import StaffEmpty from "./staff-empty.tsx";

function Row({ id, title, student, text }: { id: Id<"submissions">; title: string; student: string; text: string }) {
  const grade = useMutation(api.assessments.submissions.grade);
  const [score, setScore] = useState("");
  const [feedback, setFeedback] = useState("");
  const { run, pending } = useAction(() => grade({ submissionId: id, score: Number(score), feedback }), "Graded");
  return (
    <div className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">{title}</p>
        <Badge variant="secondary">{student}</Badge>
      </div>
      <p className="whitespace-pre-wrap rounded-xl bg-muted p-4 text-sm leading-relaxed">{text}</p>
      <div className="grid gap-3 border-t pt-4 sm:grid-cols-[120px_1fr]">
        <div className="space-y-1.5">
          <Label htmlFor={`score-${id}`}>Score (%)</Label>
          <Input id={`score-${id}`} type="number" min={0} max={100} placeholder="75" value={score} onChange={(e) => setScore(e.target.value)} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`fb-${id}`}>Feedback</Label>
          <Textarea id={`fb-${id}`} rows={2} placeholder="What went well and what to work on" value={feedback} onChange={(e) => setFeedback(e.target.value)} />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="max-w-md text-xs text-muted-foreground">Grade completeness, clarity, scripture engagement, application and effort. Never grade whether a calling is "true".</p>
        <Button disabled={pending || score === ""} onClick={() => run()}>Save grade</Button>
      </div>
    </div>
  );
}

export default function GradingTab() {
  const pending = useQuery(api.assessments.submissions.pending, {});
  if (pending === undefined) return <Skeleton className="h-24 w-full" />;
  if (pending.length === 0) return <StaffEmpty icon={ClipboardCheck} title="All caught up" description="Nothing is waiting for a grade right now." />;
  return (
    <div className="space-y-4">
      {pending.map((p) => (
        <Row key={p.submission._id} id={p.submission._id} title={p.assessment?.title ?? "Assessment"} student={p.student?.name ?? p.student?.email ?? "Student"} text={p.submission.text ?? ""} />
      ))}
    </div>
  );
}
