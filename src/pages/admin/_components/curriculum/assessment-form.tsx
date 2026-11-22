import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { useFields } from "../../_lib/use-fields.ts";

type AssessmentKind = "quiz" | "assignment" | "reflection";

// One quiz question per line: Question | option A ; option B ; option C | correct option number
function parseQuestions(text: string) {
  return text.split("\n").map((l) => l.trim()).filter(Boolean).map((line) => {
    const [prompt = "", opts = "", correct = "1"] = line.split("|").map((p) => p.trim());
    return { prompt, options: opts.split(";").map((o) => o.trim()).filter(Boolean), correctIndex: Number(correct) - 1 };
  });
}

export default function AssessmentForm({ courseId }: { courseId: Id<"courses"> }) {
  const create = useMutation(api.academics.catalog.createAssessment);
  const f = useFields({ title: "", instructions: "", passMark: "80", questions: "" });
  const [kind, setKind] = useState<AssessmentKind>("assignment");
  const { run, pending } = useAction(
    () =>
      create({
        courseId,
        title: f.values.title,
        kind,
        instructions: f.values.instructions,
        passMark: Number(f.values.passMark),
        questions: kind === "quiz" ? parseQuestions(f.values.questions) : undefined,
      }),
    "Assessment added",
  );
  return (
    <form
      className="grid gap-2"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run()) f.reset();
      }}
    >
      <Input required placeholder="Title" value={f.values.title} onChange={f.set("title")} />
      <Select value={kind} onValueChange={(v) => setKind(v as AssessmentKind)}>
        <SelectTrigger aria-label="Assessment type"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="assignment">Written assignment</SelectItem>
          <SelectItem value="reflection">Guided reflection</SelectItem>
          <SelectItem value="quiz">Quiz (auto-graded)</SelectItem>
        </SelectContent>
      </Select>
      <Textarea required placeholder="Instructions and how it will be marked" value={f.values.instructions} onChange={f.set("instructions")} />
      <Input required type="number" min={1} max={100} placeholder="Pass mark %" value={f.values.passMark} onChange={f.set("passMark")} />
      {kind === "quiz" && (
        <Textarea rows={4} placeholder={"One question per line:\nWhat is purpose? | A solution ; A job ; A hobby | 1"} value={f.values.questions} onChange={f.set("questions")} />
      )}
      <Button type="submit" disabled={pending}>Add assessment</Button>
    </form>
  );
}
