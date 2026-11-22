// Oval circuit. Everything is derived from an ellipse so the sim stays cheap.
export const A = 100;
export const B = 62;
export const ROAD_W = 11;
export const TWO_PI = Math.PI * 2;

export type Point = { x: number; z: number };

export function trackPoint(t: number, offset = 0): Point {
  return { x: (A + offset) * Math.cos(t), z: (B + offset) * Math.sin(t) };
}

export function trackAngle(x: number, z: number): number {
  const t = Math.atan2(z / B, x / A);
  return t < 0 ? t + TWO_PI : t;
}

// Approximate distance from the centre line of the road.
export function roadOffset(x: number, z: number): number {
  const t = trackAngle(x, z);
  const r = Math.hypot(x / A, z / B);
  return Math.abs(r - 1) * Math.hypot(A * Math.cos(t), B * Math.sin(t));
}

// Driving anticlockwise: the outer side of the road is the driver's left.
export function isLeftLane(x: number, z: number): boolean {
  return Math.hypot(x / A, z / B) > 1;
}

export function tangentHeading(t: number): number {
  return Math.atan2(-A * Math.sin(t), B * Math.cos(t));
}

export const CHECKPOINTS = [Math.PI / 2, Math.PI, (3 * Math.PI) / 2];
export const CONES: Point[] = [0.7, 1.6, 2.5, 3.3, 4.1, 4.9, 5.6, 6.1].map((t, i) => trackPoint(t, i % 2 ? 2.5 : -2.5));
export const PUDDLES: Point[] = [1.3, 3.0, 5.2].map((t) => trackPoint(t));
export const TOKENS: Point[] = Array.from({ length: 12 }, (_, i) => trackPoint(0.35 + (i * Math.PI) / 6, i % 2 ? 2.5 : -2.5));

// Slow traffic that drives the same way as the player, so it must be overtaken.
export const BUSES = [
  { t0: 2.2, offset: -2.8 },
  { t0: 3.9, offset: 2.8 },
  { t0: 5.4, offset: -2.8 },
];
export const BUS_SPEED = 0.07; // radians per second

// Where on each lap the question gates stand.
export const GATE_ANGLES = [1.0, 3.6];

export type Stage = { name: string; sky: string; blurb: string };
export const STAGES: Stage[] = [
  { name: "Awaken", sky: "#fcd9a8", blurb: "Ask deeper questions about purpose, meaning and direction." },
  { name: "Discover", sky: "#bae6fd", blurb: "Explore strengths, gifts, experiences and values." },
  { name: "Become", sky: "#c4b5fd", blurb: "Develop the knowledge, character and capabilities to pursue purpose." },
  { name: "Deploy", sky: "#bbf7d0", blurb: "Turn learning into action, service and contribution." },
];

export type Question = { prompt: string; left: string; right: string };
// Reflection prompts only. There are no right or wrong answers.
export const QUESTIONS: Question[][] = [
  [
    { prompt: "What are you seeking most right now?", left: "Clarity about who I am", right: "Direction for what to do" },
    { prompt: "When you think of purpose, what comes first?", left: "A sense of calling", right: "A problem I want to solve" },
  ],
  [
    { prompt: "How do you learn most about yourself?", left: "Looking back at my experiences", right: "Listening to others" },
    { prompt: "Where do your strengths show up most?", left: "Working with people", right: "Working with ideas or things" },
  ],
  [
    { prompt: "What needs the most growth right now?", left: "My character and habits", right: "My skills and knowledge" },
    { prompt: "How do you grow best?", left: "Learning on my own", right: "Learning with others" },
  ],
  [
    { prompt: "Where will you start serving?", left: "Close to home", right: "Further afield" },
    { prompt: "What will you do first?", left: "Make a plan", right: "Take a small step now" },
  ],
];

export type Choice = { stage: number; prompt: string; answer: string };

// Deterministic scatter so trees land in the same place on every load.
export function scenery(count: number): { x: number; z: number; s: number }[] {
  return Array.from({ length: count }, (_, i) => {
    const t = (i / count) * TWO_PI;
    const out = 1 + (ROAD_W / 2 + 5 + ((i * 7) % 11)) / 60;
    const side = i % 3 === 0 ? 0.6 : out;
    return { x: A * side * Math.cos(t + 0.05), z: B * side * Math.sin(t + 0.05), s: 0.8 + ((i * 13) % 10) / 14 };
  });
}
