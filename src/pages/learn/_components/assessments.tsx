import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { CheckCircle2, ClipboardCheck } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";

type Item = NonNullable<ReturnType<typeof useAssessments>>[number];

function useAssessments(courseId: Id<"courses">) {
  return useQuery(api.assessments.submissions.listForCourse, { courseId });
}

function Quiz({ item }: { item: Item }) {
  const submit = useMutation(api.assessments.submissions.submitQuiz);
  const [answers, setAnswers] = useState<number[]>([]);
  const questions = item.questions ?? [];
  const { run, pending } = useAction(async () => {
    const r = await submit({ assessmentId: item._id, answers });
    setAnswers([]);
    if (r.passed) toast.success(`Passed with ${r.score}%`);
    else toast.error(`You scored ${r.score}%. Review the lessons and try again.`);
  });
  const complete = answers.filter((a) => a !== undefined).length === questions.length;
  return (
    <div className="space-y-4">
      {questions.map((q, qi) => (
        <div key={q.prompt} className="space-y-2">
          <p className="font-medium">{qi + 1}. {q.prompt}</p>
          <div className="grid gap-2">
            {q.options.map((o, oi) => (
              <button
                key={o}
                onClick={() => setAnswers((prev) => { const next = [...prev]; next[qi] = oi; return next; })}
                className={cn(
                  "cursor-pointer rounded-lg border px-3 py-2 text-left text-sm transition-colors",
                  answers[qi] === oi ? "border-primary bg-secondary" : "hover:bg-muted",
                )}
              >
                {o}
              </button>
            ))}
          </div>
        </div>
      ))}
      <Button disabled={!complete || pending} onClick={() => run()}>Submit quiz</Button>
    </div>
  );
}

function Written({ item }: { item: Item }) {
  const submit = useMutation(api.assessments.submissions.submitWork);
  const [text, setText] = useState("");
  const { run, pending } = useAction(() => submit({ assessmentId: item._id, text }), "Submitted for review");
  return (
    <div className="space-y-3">
      <Textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write your response..." />
      <Button disabled={pending} onClick={async () => { if (await run()) setText(""); }}>Submit work</Button>
    </div>
  );
}

function Status({ item }: { item: Item }) {
  const l = item.latest;
  if (!l) return null;
  return (
    <div className="rounded-lg bg-muted p-3 text-sm">
      {l.status === "submitted" ? (
        <p>Awaiting your lecturer's review.</p>
      ) : (
        <>
          <p className="font-medium">
            Score {l.score}% <Badge variant={l.passed ? "default" : "destructive"}>{l.passed ? "Passed" : "Not passed"}</Badge>
          </p>
          {l.feedback && <p className="mt-1 text-muted-foreground">Feedback: {l.feedback}</p>}
        </>
      )}
    </div>
  );
}

export default function Assessments({ courseId }: { courseId: Id<"courses"> }) {
  const items = useAssessments(courseId);
  if (!items || items.length === 0) return null;
  return (
    <section className="space-y-4">
      <h2 className="flex items-center gap-2 text-xl font-semibold"><ClipboardCheck className="size-5 text-primary" /> Assessments</h2>
      {items.map((item) => (
        <div key={item._id} className="space-y-3 rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-6">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-semibold">{item.title}</h3>
            {item.passed && <CheckCircle2 className="size-5 text-chart-2" />}
          </div>
          <p className="text-sm text-muted-foreground">{item.instructions} Pass mark: {item.passMark}%.</p>
          <Status item={item} />
          {!item.passed && (item.kind === "quiz" ? <Quiz item={item} /> : item.latest?.status === "submitted" ? null : <Written item={item} />)}
        </div>
      ))}
    </section>
  );
}
