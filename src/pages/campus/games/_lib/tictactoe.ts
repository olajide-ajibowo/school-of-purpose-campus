export type Cell = "X" | "O" | null;
const LINES = [[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];

export function winner(b: Cell[]): Cell {
  for (const [a, c, d] of LINES) if (b[a] && b[a] === b[c] && b[a] === b[d]) return b[a];
  return null;
}

function minimax(b: Cell[], turn: "X" | "O"): number {
  const w = winner(b);
  if (w === "O") return 1;
  if (w === "X") return -1;
  if (b.every(Boolean)) return 0;
  const scores = b.flatMap((c, i) => (c ? [] : [minimax(b.map((x, j) => (j === i ? turn : x)), turn === "O" ? "X" : "O")]));
  return turn === "O" ? Math.max(...scores) : Math.min(...scores);
}

// The computer plays O and never loses; "easy" plays a random open square.
export function computerMove(b: Cell[], easy: boolean): number {
  const open = b.flatMap((c, i) => (c ? [] : [i]));
  if (easy) return open[Math.floor(Math.random() * open.length)];
  let best = open[0];
  let bestScore = -2;
  for (const i of open) {
    const s = minimax(b.map((x, j) => (j === i ? "O" : x)), "X");
    if (s > bestScore) { bestScore = s; best = i; }
  }
  return best;
}
