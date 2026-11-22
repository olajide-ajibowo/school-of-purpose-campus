// Purpose City layout: a grid of blocks and roads, ten district landmarks (one per area of purpose),
// Purpose Tower in the middle, ordinary buildings, parks, traffic routes, sparks and warning zones.
// Everything is worked out once from a fixed seed so every player gets the same city.

export const GRID = 7; // blocks per side
export const BLOCK = 40; // block width
export const ROAD = 12; // road width
export const PITCH = BLOCK + ROAD;
export const SIZE = GRID * PITCH + ROAD;
export const HALF = SIZE / 2;

export type Box = { x: number; z: number; w: number; d: number; h: number; color: string };
export type Landmark = { id: string; sphere: string; name: string; x: number; z: number; color: string; h: number };
export type Point = { x: number; z: number };
export type TrafficLane = { axis: "x" | "z"; line: number; offset: number; speed: number; color: string };

// Road centre line i (0..GRID).
export const roadLine = (i: number) => -HALF + ROAD / 2 + i * PITCH;
// Block centre for block index b (0..GRID-1).
export const blockCentre = (b: number) => roadLine(b) + PITCH / 2;

function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export const LANDMARK_DEFS: { sphere: string; name: string; color: string }[] = [
  { sphere: "Faith and ministry", name: "Cathedral of Faith", color: "#8b5cf6" },
  { sphere: "Family and marriage", name: "Family Gardens", color: "#f472b6" },
  { sphere: "Education", name: "Academy Hall", color: "#3b82f6" },
  { sphere: "Business and enterprise", name: "Enterprise Exchange", color: "#f59e0b" },
  { sphere: "Government and leadership", name: "Nation House", color: "#ef4444" },
  { sphere: "Media and communication", name: "Broadcast Tower", color: "#06b6d4" },
  { sphere: "Arts and entertainment", name: "Arts Theatre", color: "#ec4899" },
  { sphere: "Health and wellbeing", name: "Healing Centre", color: "#22c55e" },
  { sphere: "Science and technology", name: "Innovation Lab", color: "#6366f1" },
  { sphere: "Social impact", name: "Community Hub", color: "#f97316" },
];

// Blocks used by landmarks, around the middle so every district is a short drive away.
const LANDMARK_BLOCKS: [number, number][] = [
  [1, 1], [3, 1], [5, 1], [1, 3], [5, 3], [1, 5], [3, 5], [5, 5], [0, 3], [6, 3],
];
const PARK_BLOCKS: [number, number][] = [[2, 2], [4, 4], [2, 4], [4, 2], [6, 0], [0, 6]];
export const TOWER = { x: blockCentre(3), z: blockCentre(3), h: 70 };

const PALETTE = ["#d6d3d1", "#cbd5e1", "#e7e5e4", "#a8a29e", "#94a3b8", "#fde68a", "#e2e8f0", "#c7d2fe", "#fecaca", "#bbf7d0"];

export type City = {
  buildings: Box[];
  landmarks: Landmark[];
  parks: Point[];
  trees: Point[];
  solids: Box[];
  sparks: Point[];
  hazards: Point[];
  traffic: TrafficLane[];
  spawn: Point & { heading: number };
};

function key(b: [number, number]) {
  return `${b[0]},${b[1]}`;
}

export function buildCity(): City {
  const r = rng(20261122);
  const used = new Set<string>([key([3, 3])]);
  const landmarks: Landmark[] = LANDMARK_DEFS.map((d, i) => {
    const [bx, bz] = LANDMARK_BLOCKS[i];
    used.add(key([bx, bz]));
    return { id: `lm${i}`, sphere: d.sphere, name: d.name, color: d.color, x: blockCentre(bx), z: blockCentre(bz), h: 22 + Math.round(r() * 10) };
  });
  const parks: Point[] = PARK_BLOCKS.map(([bx, bz]) => {
    used.add(key([bx, bz]));
    return { x: blockCentre(bx), z: blockCentre(bz) };
  });

  const buildings: Box[] = [];
  for (let bx = 0; bx < GRID; bx++) {
    for (let bz = 0; bz < GRID; bz++) {
      if (used.has(key([bx, bz]))) continue;
      const cx = blockCentre(bx);
      const cz = blockCentre(bz);
      // Each block splits into 2 x 2 plots with a little space between.
      for (const [px, pz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const) {
        if (r() < 0.15) continue;
        const w = 12 + r() * 5;
        const d = 12 + r() * 5;
        const tall = Math.abs(bx - 3) + Math.abs(bz - 3) <= 2;
        buildings.push({
          x: cx + px * 9.5,
          z: cz + pz * 9.5,
          w,
          d,
          h: (tall ? 18 : 8) + r() * (tall ? 30 : 16),
          color: PALETTE[Math.floor(r() * PALETTE.length)],
        });
      }
    }
  }

  const trees: Point[] = [];
  for (const p of parks) {
    for (let i = 0; i < 9; i++) trees.push({ x: p.x + (r() - 0.5) * 30, z: p.z + (r() - 0.5) * 30 });
  }

  // Things you can crash into: buildings, landmark plinths and the tower base.
  const solids: Box[] = [
    ...buildings,
    ...landmarks.map((l) => ({ x: l.x, z: l.z, w: 20, d: 20, h: l.h, color: l.color })),
    { x: TOWER.x, z: TOWER.z, w: 18, d: 18, h: TOWER.h, color: "#facc15" },
  ];

  // Sparks to collect and warning zones to avoid, placed along road centre lines.
  const onRoad = (): Point => {
    const along = -HALF + ROAD + r() * (SIZE - ROAD * 2);
    const line = roadLine(Math.floor(r() * (GRID + 1)));
    return r() < 0.5 ? { x: along, z: line } : { x: line, z: along };
  };
  const sparks = Array.from({ length: 36 }, onRoad);
  const hazards = Array.from({ length: 10 }, onRoad);

  const colors = ["#dc2626", "#2563eb", "#16a34a", "#f59e0b", "#0f172a", "#f8fafc", "#7c3aed"];
  const traffic: TrafficLane[] = Array.from({ length: 14 }, (_, i) => ({
    axis: i % 2 === 0 ? "x" : "z",
    line: roadLine(Math.floor(r() * (GRID + 1))) + (r() < 0.5 ? -2.6 : 2.6),
    offset: r() * SIZE,
    speed: (8 + r() * 8) * (r() < 0.5 ? 1 : -1),
    color: colors[i % colors.length],
  }));

  return { buildings, landmarks, parks, trees, solids, sparks, hazards, traffic, spawn: { x: roadLine(3), z: roadLine(0) + 8, heading: 0 } };
}

// Where a traffic car is at time t.
export function trafficPos(l: TrafficLane, t: number): Point & { heading: number } {
  const span = SIZE;
  const raw = (((l.offset + l.speed * t) % span) + span) % span;
  const along = -HALF + raw;
  const heading = l.axis === "x" ? (l.speed > 0 ? Math.PI / 2 : -Math.PI / 2) : l.speed > 0 ? 0 : Math.PI;
  return l.axis === "x" ? { x: along, z: l.line, heading } : { x: l.line, z: along, heading };
}

// Pushes a circle out of a box. Returns the corrected position, or null when there was no contact.
export function pushOut(px: number, pz: number, radius: number, b: Box): Point | null {
  const hw = b.w / 2;
  const hd = b.d / 2;
  const cx = Math.max(b.x - hw, Math.min(px, b.x + hw));
  const cz = Math.max(b.z - hd, Math.min(pz, b.z + hd));
  const dx = px - cx;
  const dz = pz - cz;
  const dist2 = dx * dx + dz * dz;
  if (dist2 >= radius * radius) return null;
  if (dist2 > 1e-6) {
    const dist = Math.sqrt(dist2);
    return { x: cx + (dx / dist) * radius, z: cz + (dz / dist) * radius };
  }
  // Centre is inside the box: leave by the nearest side.
  const left = px - (b.x - hw);
  const right = b.x + hw - px;
  const top = pz - (b.z - hd);
  const bottom = b.z + hd - pz;
  const m = Math.min(left, right, top, bottom);
  if (m === left) return { x: b.x - hw - radius, z: pz };
  if (m === right) return { x: b.x + hw + radius, z: pz };
  if (m === top) return { x: px, z: b.z - hd - radius };
  return { x: px, z: b.z + hd + radius };
}

let cached: City | null = null;
// The city never changes, so it is built once per visit.
export const getCity = (): City => (cached ??= buildCity());
