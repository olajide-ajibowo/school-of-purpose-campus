import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { useNavigate } from "react-router-dom";
import { useReducedMotion } from "motion/react";

// The illustrated campus: buildings you tap to enter, a sky that follows Lagos time,
// and small live signs over buildings when something is happening there.

export type Sign = { text: string; tone?: "gold" | "live" };
export type Place = { id: string; name: string; to: string; x: number; y: number; sign?: Sign | null };

type Phase = "dawn" | "day" | "dusk" | "night";

export function lagosPhase(now = new Date()): Phase {
  const h = (now.getUTCHours() + 1) % 24 + now.getUTCMinutes() / 60;
  if (h >= 5.5 && h < 7.5) return "dawn";
  if (h >= 7.5 && h < 17.5) return "day";
  if (h >= 17.5 && h < 19.5) return "dusk";
  return "night";
}

const SKY: Record<Phase, [string, string, string]> = {
  dawn: ["#fbcfe8", "#fde68a", "#bae6fd"],
  day: ["#7dd3fc", "#bae6fd", "#e0f2fe"],
  dusk: ["#4c1d95", "#db2777", "#fb923c"],
  night: ["#0b1033", "#1e1b4b", "#312e81"],
};
const GRASS: Record<Phase, [string, string]> = {
  dawn: ["#9bd17f", "#6fae5a"],
  day: ["#8fd16f", "#5fa84a"],
  dusk: ["#6b9a5a", "#3f6b3a"],
  night: ["#2f4a3a", "#1d3328"],
};

// Positions are in the 1000 x 620 drawing.
export const PLACES: Omit<Place, "sign">[] = [
  { id: "square", name: "Purpose Square", to: "/square", x: 500, y: 345 },
  { id: "chapel", name: "Chapel", to: "/campus/chapel", x: 500, y: 222 },
  { id: "library", name: "Library", to: "/library", x: 285, y: 205 },
  { id: "studio", name: "Blueprint Studio", to: "/blueprint", x: 715, y: 205 },
  { id: "lecture", name: "Lecture Hall", to: "/classes", x: 185, y: 370 },
  { id: "graduation", name: "Graduation Square", to: "/results", x: 815, y: 370 },
  { id: "games", name: "Game Centre", to: "/campus/games", x: 735, y: 510 },
  { id: "gate", name: "Admissions Gate", to: "/admissions", x: 500, y: 548 },
];

const TRIBE_COLORS = ["#7c3aed", "#db2777", "#2563eb", "#d97706", "#dc2626", "#0891b2", "#c026d3", "#16a34a", "#4f46e5", "#ea580c"];

function Window({ x, y, w = 10, h = 14, lit }: { x: number; y: number; w?: number; h?: number; lit: boolean }) {
  return <rect x={x} y={y} width={w} height={h} rx={2} fill={lit ? "#fde68a" : "#dbeafe"} opacity={lit ? 1 : 0.85} />;
}

function Chapel({ lit }: { lit: boolean }) {
  return (
    <g>
      <rect x={-55} y={-40} width={110} height={70} rx={4} fill="#f5f3ff" stroke="#c4b5fd" />
      <polygon points="-62,-40 0,-88 62,-40" fill="#7c3aed" />
      <rect x={-14} y={-150} width={28} height={70} fill="#ede9fe" stroke="#c4b5fd" />
      <polygon points="-18,-150 0,-196 18,-150" fill="#6d28d9" />
      <rect x={-2} y={-222} width={4} height={28} fill="#f5c542" />
      <rect x={-10} y={-214} width={20} height={4} fill="#f5c542" />
      <path d="M -14 30 L -14 0 A 14 14 0 0 1 14 0 L 14 30 Z" fill="#6d28d9" />
      <circle cx={0} cy={-118} r={8} fill={lit ? "#fde68a" : "#c4b5fd"} />
      <Window x={-44} y={-22} lit={lit} />
      <Window x={34} y={-22} lit={lit} />
    </g>
  );
}

function Library({ lit }: { lit: boolean }) {
  return (
    <g>
      <rect x={-75} y={-55} width={150} height={85} rx={4} fill="#eff6ff" stroke="#93c5fd" />
      <rect x={-82} y={-68} width={164} height={16} rx={3} fill="#2563eb" />
      <polygon points="-70,-68 0,-100 70,-68" fill="#1d4ed8" />
      {[-60, -36, -12, 12, 36].map((x) => <rect key={x} x={x} y={-44} width={18} height={50} rx={2} fill={lit ? "#fde68a" : "#bfdbfe"} />)}
      <g fill="#1e3a8a">{[-58, -52, -46].map((x, i) => <rect key={x} x={x} y={-40 + i * 2} width={4} height={16 - i * 2} />)}</g>
      <rect x={-12} y={8} width={24} height={22} fill="#1d4ed8" />
    </g>
  );
}

function Studio({ lit }: { lit: boolean }) {
  return (
    <g>
      <rect x={-70} y={-60} width={140} height={90} rx={6} fill="#ccfbf1" stroke="#5eead4" />
      <polygon points="-76,-60 30,-92 76,-60" fill="#0d9488" />
      {[-58, -30, -2, 26].map((x) => <rect key={x} x={x} y={-48} width={24} height={34} rx={2} fill={lit ? "#fde68a" : "#e0f2fe"} stroke="#5eead4" />)}
      <rect x={-58} y={-8} width={52} height={30} rx={2} fill={lit ? "#fef3c7" : "#f0fdfa"} stroke="#5eead4" />
      <path d="M -50 14 L -20 -2 L -12 10" stroke="#0f766e" strokeWidth={2} fill="none" />
      <rect x={14} y={2} width={22} height={28} fill="#0f766e" />
    </g>
  );
}

function LectureHall({ lit }: { lit: boolean }) {
  return (
    <g>
      <rect x={-80} y={-50} width={160} height={80} fill="#faf5ff" stroke="#d8b4fe" />
      <polygon points="-90,-50 0,-92 90,-50" fill="#6b21a8" />
      <rect x={-92} y={-54} width={184} height={8} fill="#581c87" />
      {[-66, -40, -14, 12, 38, 64].map((x) => <rect key={x} x={x - 4} y={-46} width={9} height={74} fill="#f3e8ff" stroke="#d8b4fe" />)}
      <rect x={-94} y={26} width={188} height={8} fill="#e9d5ff" />
      <circle cx={0} cy={-68} r={9} fill={lit ? "#fde68a" : "#e9d5ff"} />
    </g>
  );
}

function Graduation({ lit }: { lit: boolean }) {
  return (
    <g>
      <path d="M -80 30 L -80 -30 A 80 60 0 0 1 80 -30 L 80 30 L 54 30 L 54 -24 A 54 40 0 0 0 -54 -24 L -54 30 Z" fill="#fef3c7" stroke="#f5c542" strokeWidth={2} />
      <ellipse cx={0} cy={30} rx={70} ry={12} fill="#fde68a" />
      <rect x={-3} y={-116} width={6} height={60} fill="#92400e" />
      <polygon points="3,-116 46,-104 3,-92" fill="#d97706" />
      <polygon points="-22,-62 0,-72 22,-62 0,-52" fill="#1e1b4b" />
      <circle cx={0} cy={-6} r={10} fill={lit ? "#fde68a" : "#fcd34d"} />
    </g>
  );
}

function GameCentre({ lit }: { lit: boolean }) {
  return (
    <g>
      <rect x={-62} y={-24} width={124} height={54} rx={8} fill="#fdf2f8" stroke="#f9a8d4" />
      <path d="M -62 -24 A 62 48 0 0 1 62 -24 Z" fill="#db2777" />
      <path d="M -40 -24 A 40 30 0 0 1 40 -24" stroke="#fbcfe8" strokeWidth={4} fill="none" />
      {[-44, -16, 12].map((x) => <rect key={x} x={x} y={-12} width={20} height={16} rx={3} fill={lit ? "#fde68a" : "#fbcfe8"} />)}
      <rect x={40} y={-12} width={12} height={42} fill="#be185d" />
    </g>
  );
}

function Gate() {
  return (
    <g>
      <rect x={-78} y={-60} width={22} height={90} rx={3} fill="#e7e5e4" stroke="#a8a29e" />
      <rect x={56} y={-60} width={22} height={90} rx={3} fill="#e7e5e4" stroke="#a8a29e" />
      <path d="M -60 -50 A 60 46 0 0 1 60 -50" stroke="#1e1b4b" strokeWidth={14} fill="none" />
      <rect x={-46} y={-88} width={92} height={22} rx={6} fill="#1e1b4b" />
      <text x={0} y={-73} textAnchor="middle" fontSize={11} fontWeight={700} fill="#f5c542" letterSpacing={1}>WELCOME</text>
      <circle cx={-67} cy={-66} r={6} fill="#f5c542" />
      <circle cx={67} cy={-66} r={6} fill="#f5c542" />
    </g>
  );
}

function Plaza({ flicker }: { flicker: boolean }) {
  return (
    <g>
      <ellipse cx={0} cy={0} rx={112} ry={62} fill="#efe3c6" stroke="#d6c39a" strokeWidth={2} />
      <ellipse cx={0} cy={0} rx={76} ry={40} fill="#f6eedb" />
      {TRIBE_COLORS.map((c, i) => {
        const a = (i / TRIBE_COLORS.length) * Math.PI * 2;
        const x = Math.cos(a) * 92;
        const y = Math.sin(a) * 50;
        return (
          <g key={c} transform={`translate(${x} ${y})`}>
            <rect x={-1} y={-30} width={2} height={30} fill="#78716c" />
            <polygon points="1,-30 15,-30 15,-16 8,-19 1,-16" fill={c} />
          </g>
        );
      })}
      <ellipse cx={0} cy={6} rx={22} ry={10} fill="#a8a29e" />
      <g className={flicker ? "origin-bottom animate-[flame_1.6s_ease-in-out_infinite]" : undefined} style={{ transformBox: "fill-box" }}>
        <path d="M 0 2 C -14 -8 -10 -26 0 -40 C 10 -26 14 -8 0 2 Z" fill="#f59e0b" />
        <path d="M 0 0 C -7 -6 -5 -18 0 -26 C 5 -18 7 -6 0 0 Z" fill="#fde68a" />
      </g>
    </g>
  );
}

const ART: Record<string, (lit: boolean, flicker: boolean) => ReactNode> = {
  chapel: (lit) => <Chapel lit={lit} />,
  library: (lit) => <Library lit={lit} />,
  studio: (lit) => <Studio lit={lit} />,
  lecture: (lit) => <LectureHall lit={lit} />,
  graduation: (lit) => <Graduation lit={lit} />,
  games: (lit) => <GameCentre lit={lit} />,
  gate: () => <Gate />,
  square: (_lit, flicker) => <Plaza flicker={flicker} />,
};

// Label under each building, and a sign above it when something is on.
const LABEL_Y: Record<string, number> = { square: 82, gate: 44, chapel: 42, graduation: 56, games: 50 };
const SCALE: Record<string, number> = { chapel: 0.8 };
const SIGN_Y: Record<string, number> = { chapel: -196, square: -70, gate: -110, graduation: -134, games: -66, library: -116, studio: -110, lecture: -110 };

function Tree({ x, y, s = 1, dark }: { x: number; y: number; s?: number; dark: boolean }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-3} y={-4} width={6} height={16} fill="#78350f" />
      <circle cx={0} cy={-14} r={16} fill={dark ? "#14532d" : "#16a34a"} />
      <circle cx={-9} cy={-6} r={11} fill={dark ? "#166534" : "#22c55e"} />
      <circle cx={10} cy={-7} r={12} fill={dark ? "#15803d" : "#15803d"} />
    </g>
  );
}

export default function CampusMap({ places }: { places: Place[] }) {
  const navigate = useNavigate();
  const still = useReducedMotion();
  const [phase, setPhase] = useState<Phase>(() => lagosPhase());
  const [hover, setHover] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = window.setInterval(() => setPhase(lagosPhase()), 60_000);
    return () => window.clearInterval(id);
  }, []);
  // On narrow screens the map scrolls sideways; start it centred on the plaza.
  useEffect(() => {
    const el = scroller.current;
    if (el && el.scrollWidth > el.clientWidth) el.scrollLeft = (el.scrollWidth - el.clientWidth) / 2;
  }, []);

  const [s1, s2, s3] = SKY[phase];
  const [g1, g2] = GRASS[phase];
  const lit = phase === "night" || phase === "dusk";
  const dark = phase === "night";
  const go = (to: string) => navigate(to);
  const onKey = (to: string) => (e: KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); go(to); }
  };
  const byId = new Map(places.map((p) => [p.id, p]));

  return (
    <div ref={scroller} className="overflow-x-auto rounded-3xl border shadow-sm [scrollbar-width:thin]">
      <svg viewBox="0 0 1000 620" className="block min-w-[760px]" role="group" aria-label="Campus map. Choose a building to enter.">
        <defs>
          <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={s1} />
            <stop offset="0.6" stopColor={s2} />
            <stop offset="1" stopColor={s3} />
          </linearGradient>
          <linearGradient id="grass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={g1} />
            <stop offset="1" stopColor={g2} />
          </linearGradient>
          <radialGradient id="glow">
            <stop offset="0" stopColor="#fde68a" stopOpacity="0.7" />
            <stop offset="1" stopColor="#fde68a" stopOpacity="0" />
          </radialGradient>
          <style>{`@keyframes flame{0%,100%{transform:scaleY(1)}50%{transform:scaleY(1.12) scaleX(.94)}} @keyframes drift{from{transform:translateX(-160px)}to{transform:translateX(1160px)}}`}</style>
        </defs>

        <rect width="1000" height="620" fill="url(#sky)" />
        {dark && Array.from({ length: 40 }, (_, i) => (
          <circle key={i} cx={(i * 137) % 1000} cy={(i * 53) % 150 + 8} r={i % 5 === 0 ? 1.8 : 1} fill="#fff" opacity={0.5 + ((i * 7) % 5) / 10} />
        ))}
        {phase === "night" ? <circle cx={880} cy={60} r={22} fill="#fef9c3" /> : <circle cx={phase === "dusk" ? 900 : phase === "dawn" ? 90 : 860} cy={phase === "day" ? 58 : 110} r={28} fill={phase === "day" ? "#fde047" : "#fb923c"} opacity={0.95} />}
        {!dark && [0, 1, 2].map((i) => (
          <g key={i} style={still ? { transform: `translateX(${i * 330 + 80}px)` } : { animation: `drift ${90 + i * 30}s linear ${-i * 40}s infinite` }}>
            <ellipse cx={0} cy={50 + i * 22} rx={42} ry={12} fill="#fff" opacity={0.8} />
            <ellipse cx={26} cy={44 + i * 22} rx={26} ry={10} fill="#fff" opacity={0.8} />
          </g>
        ))}

        <path d="M 0 170 C 180 130 320 150 500 140 C 680 130 820 150 1000 165 L 1000 620 L 0 620 Z" fill="url(#grass)" />

        {/* Paths from the plaza to every building. */}
        <g stroke={dark ? "#a8a29e" : "#efe3c6"} strokeWidth={22} strokeLinecap="round" fill="none" opacity={dark ? 0.55 : 1}>
          {PLACES.filter((p) => p.id !== "square").map((p) => (
            <path key={p.id} d={`M 500 345 Q ${(500 + p.x) / 2} ${(345 + p.y) / 2 + 30} ${p.x} ${p.y + 30}`} />
          ))}
        </g>

        {[[90, 230], [60, 470], [140, 560], [400, 460], [610, 470], [920, 250], [940, 520], [860, 580], [380, 250], [620, 255], [270, 520]].map(([x, y], i) => (
          <Tree key={i} x={x} y={y} s={0.8 + (i % 3) * 0.15} dark={dark} />
        ))}

        {PLACES.map((p) => {
          const place = byId.get(p.id);
          const active = hover === p.id;
          const sign = place?.sign;
          return (
            <g
              key={p.id}
              transform={`translate(${p.x} ${p.y})`}
              role="link"
              tabIndex={0}
              aria-label={`${p.name}${sign ? `. ${sign.text}` : ""}`}
              className="cursor-pointer outline-none [&:focus-visible_.focus-ring]:opacity-100"
              onClick={() => go(p.to)}
              onKeyDown={onKey(p.to)}
              onMouseEnter={() => setHover(p.id)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(p.id)}
              onBlur={() => setHover(null)}
            >
              {lit && p.id !== "gate" && <circle cx={0} cy={-20} r={110} fill="url(#glow)" opacity={0.6} />}
              <ellipse className="focus-ring opacity-0 transition-opacity" cx={0} cy={40} rx={100} ry={22} fill="none" stroke="#f5c542" strokeWidth={4} />
              <g style={{ transform: active ? "translateY(-6px)" : "translateY(0)", transition: "transform 200ms ease-out" }}>
                <g transform={`scale(${SCALE[p.id] ?? 1})`}>{ART[p.id](lit, !still)}</g>
              </g>
              <g transform={`translate(0 ${LABEL_Y[p.id] ?? 52})`}>
                <rect x={-p.name.length * 4.2 - 12} y={-13} width={p.name.length * 8.4 + 24} height={26} rx={13} fill={active ? "#1e1b4b" : "rgb(255 255 255 / 0.92)"} stroke={active ? "#f5c542" : "rgb(30 27 75 / 0.12)"} />
                <text x={0} y={5} textAnchor="middle" fontSize={14} fontWeight={600} fill={active ? "#fff" : "#1e1b4b"} style={{ fontFamily: "var(--font-serif, Georgia, serif)" }}>{p.name}</text>
              </g>
              {sign && (
                <g transform={`translate(0 ${SIGN_Y[p.id] ?? -110})`}>
                  <rect x={-sign.text.length * 3.6 - 14} y={-14} width={sign.text.length * 7.2 + 28} height={28} rx={14} fill={sign.tone === "live" ? "#dc2626" : "#f5c542"} />
                  {sign.tone === "live" && <circle cx={-sign.text.length * 3.6 - 2} cy={0} r={4} fill="#fff" className={still ? undefined : "animate-pulse"} />}
                  <text x={sign.tone === "live" ? 6 : 0} y={5} textAnchor="middle" fontSize={13} fontWeight={700} fill={sign.tone === "live" ? "#fff" : "#1e1b4b"}>{sign.text}</text>
                  <polygon points="-6,14 6,14 0,22" fill={sign.tone === "live" ? "#dc2626" : "#f5c542"} />
                </g>
              )}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
