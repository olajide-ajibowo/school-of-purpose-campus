import { useState } from "react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { shuffle } from "./_lib/shuffle.ts";
import { VERSES } from "./_lib/verses.ts";
import { useBest } from "./_lib/use-best.ts";

const ROUNDS = 8;

export default function WordChallenge() {
  const [deck, setDeck] = useState(() => shuffle(VERSES).slice(0, ROUNDS));
  const [i, setI] = useState(0);
  const [score, setScore] = useState(0);
  const [guess, setGuess] = useState("");
  const [hint, setHint] = useState(false);
  const [result, setResult] = useState<"right" | "wrong" | null>(null);
  const [done, setDone] = useState(false);
  const { best, save } = useBest("word");
  const v = deck[i];

  const check = () => {
    if (result || !guess.trim()) return;
    const ok = guess.trim().toLowerCase() === v.answer;
    setResult(ok ? "right" : "wrong");
    // A hint costs half a point so the score stays honest.
    if (ok) setScore((s) => s + (hint ? 1 : 2));
  };
  const next = () => {
    if (i + 1 >= deck.length) { setDone(true); save(score); return; }
    setI(i + 1); setGuess(""); setHint(false); setResult(null);
  };
  const restart = () => { setDeck(shuffle(VERSES).slice(0, ROUNDS)); setI(0); setScore(0); setGuess(""); setHint(false); setResult(null); setDone(false); };

  if (done) {
    return (
      <div className="mx-auto max-w-md space-y-3 text-center">
        <p className="font-serif text-3xl font-semibold">{score} / {ROUNDS * 2} points</p>
        <p className="text-muted-foreground">Your best: {Math.max(best ?? 0, score)}</p>
        <Button onClick={restart}>Play again</Button>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-lg space-y-4">
      <p className="text-sm text-muted-foreground">Verse {i + 1} of {deck.length} | Points {score} (2 per word, 1 if you used the hint)</p>
      <div className="rounded-2xl border border-foreground/10 bg-card/60 p-5 backdrop-blur-xl">
        <p className="font-serif text-xl leading-relaxed">
          {v.before} <span className="rounded bg-accent/40 px-2">{result ? v.answer : "_____"}</span> {v.after}
        </p>
        <p className="mt-2 text-sm text-muted-foreground">{v.ref} (NIV)</p>
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); check(); }}>
        <Input value={guess} onChange={(e) => setGuess(e.target.value)} placeholder="Type the missing word" disabled={result !== null} autoFocus />
        <Button type="submit" disabled={result !== null}>Check</Button>
      </form>
      {hint && !result && <p className="text-sm">Starts with "{v.answer[0]}" and has {v.answer.length} letters.</p>}
      {!result && !hint && <Button variant="ghost" size="sm" onClick={() => setHint(true)}>Show hint</Button>}
      {result && (
        <div className="flex items-center justify-between">
          <p className="text-sm font-medium">{result === "right" ? "Correct" : `Not quite. The word is "${v.answer}".`}</p>
          <Button onClick={next}>{i + 1 >= deck.length ? "Finish" : "Next verse"}</Button>
        </div>
      )}
    </div>
  );
}
