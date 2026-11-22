import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";

type Game = "tictactoe" | "quiz" | "word" | "racer" | "city";

// Personal best for one game, plus a function to record a finished round.
export function useBest(game: Game) {
  const bests = useQuery(api.games.myBests, {});
  const record = useMutation(api.games.record);
  const row = bests?.find((b) => b.game === game);
  return {
    best: row?.best ?? null,
    plays: row?.plays ?? 0,
    save: (score: number) => {
      void record({ game, score });
    },
  };
}
