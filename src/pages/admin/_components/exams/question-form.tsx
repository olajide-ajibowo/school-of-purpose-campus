import { useState } from "react";
import { useMutation } from "convex/react";
import { Check, Plus, X } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";
import { EXAM_KINDS, TYPE_LABEL, type ExamKind } from "@/lib/exam-kinds.ts";

type QType = keyof typeof TYPE_LABEL;

// A friendly question writer: click the right answer instead of typing option numbers.
export default function QuestionForm({ courseId, kind }: { courseId: Id<"courses">; kind: ExamKind }) {
  const add = useMutation(api.exams.staff.addQuestion);
  const types = EXAM_KINDS[kind].types;
  const [type, setType] = useState<QType>(types[0]!);
  const [prompt, setPrompt] = useState("");
  const [options, setOptions] = useState<string[]>(["", "", "", ""]);
  const [correct, setCorrect] = useState<number[]>([]);
  const [answers, setAnswers] = useState("");
  const [marks, setMarks] = useState(kind === "assignment" ? "10" : "1");
  const activeType = types.includes(type) ? type : types[0]!;

  const reset = () => {
    setPrompt("");
    setOptions(["", "", "", ""]);
    setCorrect([]);
    setAnswers("");
  };
  const toggle = (i: number) =>
    setCorrect((c) => (activeType === "multi" ? (c.includes(i) ? c.filter((x) => x !== i) : [...c, i]) : [i]));

  const { run, pending } = useAction(async () => {
    // Drop empty option rows but keep the chosen answers pointing at the right options.
    const kept = options.map((text, i) => ({ text: text.trim(), i })).filter((o) => o.text);
    const key =
      activeType === "short"
        ? answers.split("\n")
        : activeType === "essay"
          ? []
          : correct.map((c) => (activeType === "truefalse" ? c : kept.findIndex((o) => o.i === c))).filter((c) => c >= 0).map(String);
    await add({ courseId, kind, type: activeType, prompt, options: kept.map((o) => o.text), correct: key, marks: Number(marks) });
    reset();
  }, "Question added");

  const isChoice = activeType === "single" || activeType === "multi";
  return (
    <form
      className="space-y-4"
      onSubmit={(e) => {
        e.preventDefault();
        void run();
      }}
    >
      {types.length > 1 && (
        <div className="flex flex-wrap gap-2">
          {types.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => { setType(t); setCorrect([]); }}
              className={cn("cursor-pointer rounded-full px-3 py-1.5 text-sm font-medium transition-colors", activeType === t ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70")}
            >
              {TYPE_LABEL[t]}
            </button>
          ))}
        </div>
      )}
      <Textarea
        required
        value={prompt}
        onChange={(e) => setPrompt(e.target.value)}
        placeholder={activeType === "essay" ? "In your own words, explain the difference between your purpose and your assignment..." : "What is the first step in discovering your purpose?"}
      />

      {isChoice && (
        <div className="space-y-2">
          <p className="text-xs text-muted-foreground">{activeType === "multi" ? "Tick every correct option." : "Tick the correct option."}</p>
          {options.map((o, i) => (
            <div key={i} className="flex items-center gap-2">
              <button
                type="button"
                aria-label={`Mark option ${i + 1} correct`}
                onClick={() => toggle(i)}
                className={cn("flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full border-2 transition-colors", correct.includes(i) ? "border-chart-2 bg-chart-2 text-white" : "border-border hover:border-chart-2")}
              >
                {correct.includes(i) && <Check className="size-4" />}
              </button>
              <Input value={o} onChange={(e) => setOptions(options.map((x, j) => (j === i ? e.target.value : x)))} placeholder={`Option ${i + 1}`} />
              {options.length > 2 && (
                <Button type="button" size="icon" variant="ghost" aria-label="Remove option" onClick={() => { setOptions(options.filter((_, j) => j !== i)); setCorrect([]); }}>
                  <X className="size-4" />
                </Button>
              )}
            </div>
          ))}
          {options.length < 6 && (
            <Button type="button" size="sm" variant="ghost" onClick={() => setOptions([...options, ""])}><Plus className="size-4" /> Add option</Button>
          )}
        </div>
      )}

      {activeType === "truefalse" && (
        <div className="flex gap-2">
          {["True", "False"].map((label, i) => (
            <button
              key={label}
              type="button"
              onClick={() => setCorrect([i])}
              className={cn("flex-1 cursor-pointer rounded-xl border-2 py-2.5 text-sm font-semibold transition-colors", correct[0] === i ? "border-chart-2 bg-chart-2/15" : "border-border hover:border-chart-2")}
            >
              {label} is correct
            </button>
          ))}
        </div>
      )}

      {activeType === "short" && (
        <Textarea rows={2} value={answers} onChange={(e) => setAnswers(e.target.value)} placeholder={"Accepted answers, one per line\nPurpose"} />
      )}

      <div className="flex flex-wrap items-end gap-3">
        <div className="space-y-1">
          <Label htmlFor={`marks-${kind}`}>Marks</Label>
          <Input id={`marks-${kind}`} className="w-24" type="number" min={1} max={100} value={marks} onChange={(e) => setMarks(e.target.value)} />
        </div>
        <Button type="submit" disabled={pending}><Plus className="size-4" /> Add question</Button>
      </div>
    </form>
  );
}
