import { useEffect, useState } from "react";
import { Timer } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { cn } from "@/lib/utils.ts";
import { QUIZ } from "./_lib/quiz-data.ts";
import { shuffle } from "./_lib/shuffle.ts";
import { useBest } from "./_lib/use-best.ts";

const ROUNDS = 10;
const SECONDS = 20;

type Round = { q: string; options: string[]; correct: string };

function newGame(): Round[] {
  return shuffle(QUIZ).slice(0, ROUNDS).map((x) => ({ q: x.q, options: shuffle(x.options), correct: x.options[x.answer] }));
}

export default function BibleQuiz() {
  const [rounds, setRounds] = useState<Round[]>(newGame);
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  const [left, setLeft] = useState(SECONDS);
  const [done, setDone] = useState(false);
  const { best, save } = useBest("quiz");
  // Running out of time counts as a wrong answer, so the question locks when the clock hits zero.
  const timedOut = left <= 0;
  const locked = picked !== null || timedOut;

  useEffect(() => {
    if (done || locked) return;
    const t = setInterval(() => {
      setLeft((l) => l - 1);
    }, 1000);
    return () => clearInterval(t);
  }, [done, locked, i]);

  const choose = (o: string) => {
    if (locked) return;
    setPicked(o);
    if (o === rounds[i].correct) setScore((s) => s + 1);
  };
  const next = () => {
    if (i + 1 >= ROUNDS) {
      setDone(true);
      save(score);
      return;
    }
    setI(i + 1); setPicked(null); setLeft(SECONDS);
  };
  const restart = () => { setRounds(newGame()); setI(0); setScore(0); setPicked(null); setLeft(SECONDS); setDone(false); };

  if (done) {
    return (
      <div className="mx-auto max-w-md space-y-3 text-center">
        <p className="font-serif text-3xl font-semibold">{score} / {ROUNDS}</p>
        <p className="text-muted-foreground">Your best: {Math.max(best ?? 0, score)} / {ROUNDS}</p>
        <Button onClick={restart}>Play again</Button>
      </div>
    );
  }
  const r = rounds[i];
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <div className="flex items-center justify-between text-sm">
        <span>Question {i + 1} of {ROUNDS} | Score {score}</span>
        <span className="flex items-center gap-1 font-mono"><Timer className="size-4" /> {Math.max(0, left)}s</span>
      </div>
      <Progress value={(left / SECONDS) * 100} />
      <p className="font-serif text-xl font-semibold">{r.q}</p>
      <div className="grid gap-2">
        {r.options.map((o) => (
          <button key={o} onClick={() => choose(o)} disabled={locked}
            className={cn("cursor-pointer rounded-xl border border-foreground/10 bg-card/60 p-3 text-left backdrop-blur-xl transition hover:bg-card disabled:cursor-default",
              locked && o === r.correct && "border-accent bg-accent/30",
              locked && o === picked && o !== r.correct && "border-destructive bg-destructive/20")}>
            {o}
          </button>
        ))}
      </div>
      {locked && (
        <div className="flex items-center justify-between">
          <p className="text-sm">{picked === r.correct ? "Correct" : picked === null ? "Time is up" : "Not quite"}. Answer: {r.correct}</p>
          <Button onClick={next}>{i + 1 >= ROUNDS ? "Finish" : "Next"}</Button>
        </div>
      )}
    </div>
  );
}
