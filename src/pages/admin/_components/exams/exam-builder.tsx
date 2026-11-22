import { useState } from "react";
import { useMutation } from "convex/react";
import { Users } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { EXAM_KINDS, KIND_UI, type ExamKind } from "@/lib/exam-kinds.ts";

type Props = { courseId: Id<"courses">; kind: ExamKind; picked: Id<"questionBank">[]; onCreated: () => void };

const DEFAULT_TITLE: Record<ExamKind, string> = { classwork: "Class work", assignment: "Assignment", final: "Final exam" };

export default function ExamBuilder({ courseId, kind, picked, onCreated }: Props) {
  const create = useMutation(api.exams.staff.create);
  const rule = EXAM_KINDS[kind];
  const ui = KIND_UI[kind];
  const [title, setTitle] = useState("");
  const [instructions, setInstructions] = useState("");
  const [settings, setSettings] = useState({ ...rule.defaults });
  const [group, setGroup] = useState(false);
  const [shuffle, setShuffle] = useState(true);
  const ready = picked.length >= rule.minQuestions;
  const num = (k: keyof typeof settings) => (e: { target: { value: string } }) => setSettings({ ...settings, [k]: Number(e.target.value) });

  const { run, pending } = useAction(async () => {
    await create({
      courseId,
      kind,
      groupWork: group,
      title: title.trim() || DEFAULT_TITLE[kind],
      instructions,
      ...settings,
      shuffleQuestions: shuffle,
      shuffleOptions: shuffle,
      questionIds: picked,
    });
    setTitle("");
    setInstructions("");
    onCreated();
  }, "Saved as closed. Open it from the list when students should start.");

  return (
    <div className="space-y-4 rounded-2xl border border-foreground/10 bg-card p-5 shadow-[0_8px_24px_-14px_rgb(0_0_0/0.25)]">
      <div className="flex items-center gap-3">
        <span className={`flex size-10 items-center justify-center rounded-xl ${ui.tone}`}><ui.icon className="size-5" /></span>
        <div>
          <p className="font-semibold">Create {rule.label.toLowerCase()}</p>
          <p className="text-xs text-muted-foreground">From the questions you select</p>
        </div>
      </div>
      <div className="space-y-1.5">
        <div className="flex justify-between text-xs">
          <span>{picked.length} selected</span>
          <span className={ready ? "text-chart-2 font-semibold" : "text-muted-foreground"}>{rule.minQuestions === 1 ? "1 or more" : `${rule.minQuestions} needed`}</span>
        </div>
        <Progress value={Math.min(100, (picked.length / rule.minQuestions) * 100)} className="h-1.5" />
      </div>
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={DEFAULT_TITLE[kind]} aria-label="Title" />
      <Textarea rows={3} value={instructions} onChange={(e) => setInstructions(e.target.value)} placeholder={kind === "assignment" ? "Write 500 to 800 words. Use examples from your own life." : "Answer every question. You can save and come back."} aria-label="Instructions" />
      <div className="grid grid-cols-3 gap-2">
        <div className="space-y-1"><Label className="text-xs">Minutes</Label><Input type="number" aria-label="Minutes" min={0} value={settings.durationMin} onChange={num("durationMin")} /></div>
        <div className="space-y-1"><Label className="text-xs">Pass %</Label><Input type="number" aria-label="Pass mark percent" min={0} max={100} value={settings.passMark} onChange={num("passMark")} /></div>
        <div className="space-y-1"><Label className="text-xs">Attempts</Label><Input type="number" aria-label="Attempts allowed" min={1} max={10} value={settings.maxAttempts} onChange={num("maxAttempts")} /></div>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">0 minutes means no time limit.</p>
      {kind === "assignment" ? (
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-muted/60 p-3 text-sm">
          <span className="flex items-center gap-2"><Users className="size-4 text-primary" /> Group assignment</span>
          <Switch checked={group} onCheckedChange={setGroup} />
        </label>
      ) : (
        <label className="flex cursor-pointer items-center gap-2 text-sm"><Checkbox checked={shuffle} onCheckedChange={(c) => setShuffle(c === true)} /> Shuffle questions and options for each student</label>
      )}
      <Button className="w-full" disabled={!ready || pending} onClick={() => void run()}>
        Create {rule.label.toLowerCase()}
      </Button>
    </div>
  );
}
