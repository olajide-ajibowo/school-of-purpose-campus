import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { computerMove, winner, type Cell } from "./_lib/tictactoe.ts";
import { nextVerse, type PurposeVerse } from "./_lib/purpose-verses.ts";
import { useBest } from "./_lib/use-best.ts";

type Mode = "easy" | "hard" | "friend";
const EMPTY: Cell[] = Array(9).fill(null);

export default function TicTacToe() {
  const [mode, setMode] = useState<Mode>("easy");
  const [board, setBoard] = useState<Cell[]>(EMPTY);
  const [turn, setTurn] = useState<"X" | "O">("X");
  const [verses, setVerses] = useState<(PurposeVerse | null)[]>(Array(9).fill(null));
  const [panel, setPanel] = useState<PurposeVerse | null>(null);
  const [thinking, setThinking] = useState(false);
  const timer = useRef<number | null>(null);
  const lastRef = useRef<string | null>(null);
  const { best, save } = useBest("tictactoe");
  const win = winner(board);
  const draw = !win && board.every(Boolean);
  const over = !!win || draw;

  useEffect(() => () => { if (timer.current) window.clearTimeout(timer.current); }, []);

  const reveal = (i: number) => {
    const v = nextVerse(lastRef.current);
    lastRef.current = v.ref;
    setVerses((prev) => prev.map((p, j) => (j === i ? v : p)));
    setPanel(v);
  };

  const place = (b: Cell[], i: number, mark: "X" | "O") => {
    const next = b.map((c, j) => (j === i ? mark : c));
    setBoard(next);
    reveal(i);
    return next;
  };

  const play = (i: number) => {
    // Locked while the computer is replying, after the game ends, or on an occupied square.
    if (board[i] || over || thinking || (mode !== "friend" && turn === "O")) return;
    const next = place(board, i, turn);
    const done = winner(next) || next.every(Boolean);
    if (done) {
      if (mode !== "friend" && winner(next) === "X") save((best ?? 0) + 1);
      return;
    }
    if (mode === "friend") { setTurn(turn === "X" ? "O" : "X"); return; }
    setThinking(true);
    timer.current = window.setTimeout(() => {
      place(next, computerMove(next, mode === "easy"), "O");
      setThinking(false);
    }, 450);
  };

  const reset = (m: Mode = mode) => {
    if (timer.current) window.clearTimeout(timer.current);
    setThinking(false); setMode(m); setBoard(EMPTY); setTurn("X");
    setVerses(Array(9).fill(null)); setPanel(null); lastRef.current = null;
  };

  const status = win
    ? mode === "friend" ? `${win} wins` : win === "X" ? "You win" : "Computer wins"
    : draw ? "A draw" : mode === "friend" ? `${turn}'s turn` : thinking ? "Computer is thinking" : "Your turn (X)";

  return (
    <div className="mx-auto max-w-sm space-y-4 text-center">
      <div className="flex flex-wrap justify-center gap-2">
        {(["easy", "hard", "friend"] as const).map((m) => (
          <Button key={m} size="sm" variant={mode === m ? "default" : "secondary"} onClick={() => reset(m)}>
            {m === "friend" ? "Two players" : `Computer (${m})`}
          </Button>
        ))}
      </div>
      <p className="font-semibold" aria-live="polite">{status}</p>
      <div className="grid grid-cols-3 gap-2">
        {board.map((c, i) => (
          <button
            key={i}
            type="button"
            onClick={() => play(i)}
            aria-label={`Square ${i + 1}${c ? `, ${c}` : ""}`}
            className={cn(
              "relative flex aspect-square touch-manipulation select-none flex-col items-center justify-center rounded-2xl border border-foreground/10 bg-card font-serif text-5xl transition active:scale-95",
              c === "X" ? "text-primary" : "text-accent-foreground",
              !c && !over && "cursor-pointer",
            )}
          >
            <span className="pointer-events-none">{c}</span>
            {verses[i] && <span className="pointer-events-none absolute inset-x-0 bottom-1 truncate px-1 font-sans text-[10px] font-medium text-muted-foreground">{verses[i].ref}</span>}
          </button>
        ))}
      </div>
      {panel && (
        <div className="relative rounded-2xl border bg-secondary p-4 text-left text-secondary-foreground">
          <button type="button" aria-label="Dismiss verse" onClick={() => setPanel(null)} className="absolute right-2 top-2 cursor-pointer rounded-full p-1 hover:bg-background/60">
            <X className="size-4" />
          </button>
          <p className="pr-6 font-serif text-sm leading-relaxed">{panel.text}</p>
          <p className="mt-1 text-xs font-semibold">{panel.ref} (NIV)</p>
        </div>
      )}
      {over && (
        <div className="rounded-2xl border border-primary/30 bg-primary/5 p-3 text-sm">
          <p className="font-semibold">A reflection to take with you</p>
          <p className="text-muted-foreground">You were created for good works. What is one small thing you can do this week that serves someone else?</p>
        </div>
      )}
      <Button onClick={() => reset()}>New game</Button>
      <p className="text-xs text-muted-foreground">Two players share this device. Your wins against the computer: {best ?? 0}.</p>
    </div>
  );
}
