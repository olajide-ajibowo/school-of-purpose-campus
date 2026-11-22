import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, BookOpen, Check, Compass, Eye, Layers, Sprout, Telescope } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { cn } from "@/lib/utils.ts";
import { QUEST_STAGES, TOTAL_QUESTIONS } from "./_lib/quest-content.ts";
import type { QuestStageId } from "./_lib/quest-content.ts";

const STAGE_ICON: Record<QuestStageId, LucideIcon> = {
  up: Telescope,
  within: Eye,
  around: Compass,
  pca: Layers,
  walk: Sprout,
};

type Answers = Record<string, number>;

export default function PurposeQuest() {
  const [stageIdx, setStageIdx] = useState(0);
  const [qIdx, setQIdx] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const [reflections, setReflections] = useState<Record<string, string>>({});
  const [phase, setPhase] = useState<"intro" | "question" | "reflect" | "done">("intro");

  const stage = QUEST_STAGES[stageIdx];
  const question = stage?.questions[qIdx];
  const picked = question ? answers[question.id] : undefined;
  const aligned = QUEST_STAGES.flatMap((s) => s.questions).filter(
    (q) => answers[q.id] !== undefined && q.choices[answers[q.id]].aligned,
  ).length;

  const restart = () => {
    setStageIdx(0);
    setQIdx(0);
    setAnswers({});
    setReflections({});
    setPhase("intro");
  };

  const next = () => {
    if (qIdx + 1 < stage.questions.length) {
      setQIdx(qIdx + 1);
    } else {
      setPhase("reflect");
    }
  };

  const nextStage = () => {
    if (stageIdx + 1 < QUEST_STAGES.length) {
      setStageIdx(stageIdx + 1);
      setQIdx(0);
      setPhase("intro");
    } else {
      setPhase("done");
    }
  };

  return (
    <div className="mx-auto max-w-xl space-y-5">
      <StageRail current={phase === "done" ? QUEST_STAGES.length : stageIdx} />
      <AnimatePresence mode="wait">
        {phase === "intro" && (
          <motion.div key={`intro-${stage.id}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4 rounded-2xl border bg-card/70 p-5 backdrop-blur-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">{stage.subtitle}</p>
            <h2 className="font-serif text-3xl font-semibold">{stage.title}</h2>
            <p className="text-muted-foreground">{stage.intro}</p>
            <p className="text-xs text-muted-foreground">
              There are no trick answers. Each choice shows you what the book teaches about it.
            </p>
            <Button onClick={() => setPhase("question")}>Begin <ArrowRight className="size-4" /></Button>
          </motion.div>
        )}

        {phase === "question" && question && (
          <motion.div key={question.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold uppercase tracking-widest text-primary">{stage.title}</span>
              <span className="text-muted-foreground">{qIdx + 1} of {stage.questions.length}</span>
            </div>
            <p className="text-xs font-medium text-muted-foreground">{question.principle}</p>
            <p className="font-serif text-xl leading-snug">{question.scene}</p>
            <p className="font-medium">{question.prompt}</p>
            <div className="grid gap-2">
              {question.choices.map((c, i) => {
                const chosen = picked === i;
                const revealed = picked !== undefined;
                return (
                  <button
                    key={c.text}
                    disabled={revealed}
                    onClick={() => setAnswers({ ...answers, [question.id]: i })}
                    className={cn(
                      "cursor-pointer rounded-xl border p-3 text-left text-sm transition disabled:cursor-default",
                      !revealed && "bg-card/70 hover:bg-card hover:border-primary/40",
                      chosen && c.aligned && "border-primary bg-primary/10",
                      chosen && !c.aligned && "border-chart-3 bg-chart-3/10",
                      revealed && !chosen && "opacity-60",
                    )}
                  >
                    {c.text}
                  </button>
                );
              })}
            </div>
            {picked !== undefined && (
              <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="space-y-3 rounded-xl border bg-secondary/60 p-4">
                <p className="text-sm">{question.choices[picked].feedback}</p>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><BookOpen className="size-3.5" /> {question.book}</p>
                <Button size="sm" onClick={next}>
                  {qIdx + 1 < stage.questions.length ? "Next" : "Finish this stage"} <ArrowRight className="size-4" />
                </Button>
              </motion.div>
            )}
          </motion.div>
        )}

        {phase === "reflect" && (
          <motion.div key={`reflect-${stage.id}`} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4 rounded-2xl border bg-card/70 p-5 backdrop-blur-xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-primary">{stage.title}: apply it</p>
            <p className="font-serif text-xl">{stage.reflection}</p>
            <Textarea
              rows={4}
              value={reflections[stage.id] ?? ""}
              onChange={(e) => setReflections({ ...reflections, [stage.id]: e.target.value })}
              placeholder="Write freely. This stays on your screen and is not saved."
            />
            <Button onClick={nextStage}>{stageIdx + 1 < QUEST_STAGES.length ? "Continue" : "See my summary"} <ArrowRight className="size-4" /></Button>
          </motion.div>
        )}

        {phase === "done" && (
          <motion.div key="done" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
            <h2 className="font-serif text-3xl font-semibold">Quest complete</h2>
            <p className="text-muted-foreground">
              You made choices in line with the book on {aligned} of {TOTAL_QUESTIONS} scenarios. This is a practice tool, not a verdict on your calling.
            </p>
            <div className="space-y-2">
              {QUEST_STAGES.map((s) => {
                const Icon = STAGE_ICON[s.id];
                return (
                  <div key={s.id} className="rounded-xl border bg-card/70 p-3">
                    <p className="flex items-center gap-2 text-sm font-semibold"><Icon className="size-4 text-primary" /> {s.title}</p>
                    {reflections[s.id] ? (
                      <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{reflections[s.id]}</p>
                    ) : (
                      <p className="mt-1 text-xs text-muted-foreground">No reflection written.</p>
                    )}
                  </div>
                );
              })}
            </div>
            <p className="text-xs text-muted-foreground">
              To keep your notes, copy them into your Blueprint. The book says your blueprint is not something you create but something you uncover as you pursue God.
            </p>
            <Button onClick={restart}>Walk the path again</Button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

function StageRail({ current }: { current: number }) {
  return (
    <ol className="flex items-center gap-1.5" aria-label="Quest stages">
      {QUEST_STAGES.map((s, i) => {
        const Icon = STAGE_ICON[s.id];
        const done = i < current;
        return (
          <li key={s.id} className="flex flex-1 items-center gap-1.5" aria-current={i === current ? "step" : undefined}>
            <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-full border text-xs", done && "border-primary bg-primary text-primary-foreground", i === current && "border-primary text-primary", i > current && "text-muted-foreground")}>
              {done ? <Check className="size-3.5" /> : <Icon className="size-3.5" />}
            </span>
            {i < QUEST_STAGES.length - 1 && <span className={cn("h-0.5 flex-1 rounded-full", done ? "bg-primary" : "bg-muted")} />}
          </li>
        );
      })}
    </ol>
  );
}
