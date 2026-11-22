import { useMemo, useRef, useState, type MutableRefObject } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { ControlStore } from "./audio.ts";
import {
  A, BUSES, BUS_SPEED, CHECKPOINTS, CONES, GATE_ANGLES, PUDDLES, QUESTIONS, ROAD_W, STAGES, TOKENS, TWO_PI,
  isLeftLane, roadOffset, scenery, tangentHeading, trackAngle, trackPoint, type Choice, type Question,
} from "./track.ts";
import { Bus, Landmarks, CAMPUS_THEME, Tree } from "./themes.tsx";

export type Controls = { up: boolean; down: boolean; left: boolean; right: boolean };
export type Phase = "menu" | "countdown" | "racing" | "paused" | "finished";
export type Hud = {
  speed: number; lap: number; time: number; tokens: number; lapTimes: number[];
  stage: number; gate: Question | null; lastChoice: string | null;
};
export type RaceResult = { time: number; tokens: number; lapTimes: number[]; choices: Choice[] };

type Props = {
  phaseRef: MutableRefObject<Phase>;
  controls: ControlStore;
  laps: number;
  low: boolean;
  onHud: (h: Hud) => void;
  onEvent: (kind: "token" | "hit" | "lap" | "gate") => void;
  onFinish: (r: RaceResult) => void;
};

const START_T = 0.1;
const ROAD_COLOR = "#3a3446";

function Road() {
  const segs = useMemo(() => {
    const N = 110;
    return Array.from({ length: N }, (_, i) => {
      const p = trackPoint((i / N) * TWO_PI);
      const q = trackPoint(((i + 1) / N) * TWO_PI);
      const dx = q.x - p.x;
      const dz = q.z - p.z;
      return { x: (p.x + q.x) / 2, z: (p.z + q.z) / 2, len: Math.hypot(dx, dz), rot: Math.atan2(dx, dz), dash: i % 2 === 0 };
    });
  }, []);
  return (
    <group>
      {segs.map((s, i) => (
        <group key={i} position={[s.x, 0, s.z]} rotation={[0, s.rot, 0]}>
          <mesh position={[0, 0.02, 0]}><boxGeometry args={[ROAD_W, 0.04, s.len * 1.05]} /><meshStandardMaterial color={ROAD_COLOR} /></mesh>
          <mesh position={[ROAD_W / 2, 0.05, 0]}><boxGeometry args={[0.3, 0.05, s.len * 1.05]} /><meshStandardMaterial color={s.dash ? "#ffffff" : "#6d28d9"} /></mesh>
          <mesh position={[-ROAD_W / 2, 0.05, 0]}><boxGeometry args={[0.3, 0.05, s.len * 1.05]} /><meshStandardMaterial color={s.dash ? "#ffffff" : "#6d28d9"} /></mesh>
          {s.dash && <mesh position={[0, 0.05, 0]}><boxGeometry args={[0.2, 0.05, s.len * 0.5]} /><meshStandardMaterial color="#fde68a" /></mesh>}
        </group>
      ))}
    </group>
  );
}

function textTexture(lines: string[], bg: string, fg: string, w = 512, h = 256): THREE.CanvasTexture {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d");
  if (g) {
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);
    g.fillStyle = fg;
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = "bold 40px Georgia, serif";
    const words = lines.join(" ").split(" ");
    const rows: string[] = [];
    let cur = "";
    for (const word of words) {
      if (g.measureText(`${cur} ${word}`.trim()).width > w - 40) { rows.push(cur); cur = word; } else cur = `${cur} ${word}`.trim();
    }
    rows.push(cur);
    rows.forEach((r, i) => g.fillText(r, w / 2, h / 2 + (i - (rows.length - 1) / 2) * 50));
  }
  return new THREE.CanvasTexture(c);
}

function Board({ text, color, position, rotY }: { text: string; color: string; position: [number, number, number]; rotY: number }) {
  const map = useMemo(() => textTexture([text], color, "#ffffff"), [text, color]);
  return (
    <mesh position={position} rotation={[0, rotY, 0]}>
      <planeGeometry args={[ROAD_W / 2 - 0.4, 3.2]} />
      <meshStandardMaterial map={map} side={THREE.DoubleSide} />
    </mesh>
  );
}

// A gate stands across the road: the outer half is the driver's left answer, the inner half is the right.
function Gate({ angle, q }: { angle: number; q: Question }) {
  const rot = tangentHeading(angle) + Math.PI;
  const outer = trackPoint(angle, ROAD_W / 4);
  const inner = trackPoint(angle, -ROAD_W / 4);
  const l = trackPoint(angle, ROAD_W / 2 + 0.4);
  const r = trackPoint(angle, -ROAD_W / 2 - 0.4);
  return (
    <group>
      <Board text={q.left} color="#7c3aed" position={[outer.x, 5.4, outer.z]} rotY={rot} />
      <Board text={q.right} color="#15803d" position={[inner.x, 5.4, inner.z]} rotY={rot} />
      {[l, r].map((p, i) => <mesh key={i} position={[p.x, 3, p.z]}><boxGeometry args={[0.5, 6, 0.5]} /><meshStandardMaterial color="#f8fafc" /></mesh>)}
    </group>
  );
}

function StageSign({ stage }: { stage: number }) {
  const s = STAGES[stage] ?? STAGES[0]!;
  const map = useMemo(() => textTexture([`Stage ${stage + 1}: ${s.name}`], "#3b0764", "#86efac", 512, 128), [stage, s.name]);
  return (
    <mesh position={[A, 9.2, -0.6]} rotation={[0, Math.PI, 0]}>
      <planeGeometry args={[14, 3.5]} />
      <meshStandardMaterial map={map} side={THREE.DoubleSide} />
    </mesh>
  );
}

function Campus({ low, stage }: { low: boolean; stage: number }) {
  const cfg = CAMPUS_THEME;
  const trees = useMemo(() => scenery(low ? 26 : 56), [low]);
  const sign = useMemo(() => textTexture([cfg.sign], "#1e3a8a", "#ffffff", 512, 128), [cfg.sign]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}><planeGeometry args={[600, 600]} /><meshStandardMaterial color={cfg.ground} /></mesh>
      {trees.map((t, i) => <group key={i} position={[t.x, 0, t.z]}><Tree cfg={cfg} s={t.s} /></group>)}
      {/* The School */}
      <mesh position={[0, 2.5, 0]}><boxGeometry args={[18, 5, 9]} /><meshStandardMaterial color="#f5f3ff" /></mesh>
      <mesh position={[0, 5.6, 0]}><boxGeometry args={[19, 1.2, 10]} /><meshStandardMaterial color="#5b21b6" /></mesh>
      <mesh position={[0, 8, -5.4]} rotation={[0, Math.PI, 0]}><planeGeometry args={[16, 3]} /><meshStandardMaterial map={textTexture(["SCHOOL OF PURPOSE"], "#3b0764", "#86efac", 512, 96)} side={THREE.DoubleSide} /></mesh>
      <Landmarks />
      {/* Street name sign beside the road */}
      <mesh position={[A + ROAD_W / 2 + 4, 4, 18]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[9, 2.2]} /><meshStandardMaterial map={sign} side={THREE.DoubleSide} /></mesh>
      <mesh position={[A + ROAD_W / 2 + 4, 1.5, 18]}><boxGeometry args={[0.3, 3, 0.3]} /><meshStandardMaterial color="#64748b" /></mesh>
      {/* Finish line and arch */}
      <mesh position={[A, 0.07, 0]}><boxGeometry args={[ROAD_W, 0.02, 1.4]} /><meshStandardMaterial color="#ffffff" /></mesh>
      <mesh position={[A - ROAD_W / 2 - 0.5, 4.5, 0]}><boxGeometry args={[0.6, 9, 0.6]} /><meshStandardMaterial color="#6d28d9" /></mesh>
      <mesh position={[A + ROAD_W / 2 + 0.5, 4.5, 0]}><boxGeometry args={[0.6, 9, 0.6]} /><meshStandardMaterial color="#6d28d9" /></mesh>
      <mesh position={[A, 8.6, 0]}><boxGeometry args={[ROAD_W + 1.6, 0.8, 0.8]} /><meshStandardMaterial color="#4ade80" /></mesh>
      <StageSign stage={stage} />
      {CHECKPOINTS.map((t) => {
        const l = trackPoint(t, -ROAD_W / 2 - 0.5);
        const r = trackPoint(t, ROAD_W / 2 + 0.5);
        return (
          <group key={t}>
            <mesh position={[l.x, 1.5, l.z]}><boxGeometry args={[0.5, 3, 0.5]} /><meshStandardMaterial color="#a78bfa" /></mesh>
            <mesh position={[r.x, 1.5, r.z]}><boxGeometry args={[0.5, 3, 0.5]} /><meshStandardMaterial color="#a78bfa" /></mesh>
          </group>
        );
      })}
      {CONES.map((c, i) => <mesh key={i} position={[c.x, 0.7, c.z]}><coneGeometry args={[0.7, 1.4, 10]} /><meshStandardMaterial color="#f97316" /></mesh>)}
      {PUDDLES.map((p, i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[p.x, 0.07, p.z]}><circleGeometry args={[2.8, 20]} /><meshStandardMaterial color="#38bdf8" transparent opacity={0.75} /></mesh>
      ))}
    </group>
  );
}

export default function RaceScene({ phaseRef, controls, laps, low, onHud, onEvent, onFinish }: Props) {
  const carRef = useRef<THREE.Group>(null);
  const tokenRefs = useRef<(THREE.Mesh | null)[]>([]);
  const busRefs = useRef<(THREE.Group | null)[]>([]);
  const [stage, setStage] = useState(0);
  const start = trackPoint(START_T);
  const sim = useRef({
    x: start.x, z: start.z, h: tangentHeading(START_T), v: 0,
    lap: 0, cp: 0, time: 0, lapStart: 0, tokens: 0, hud: 0, cd: 0, lastChoice: null as string | null, choiceUntil: 0,
    got: new Set<number>(), gates: new Set<number>(), lapTimes: [] as number[], choices: [] as Choice[],
  });
  const cfg = CAMPUS_THEME;
  const questions = QUESTIONS[Math.min(stage, QUESTIONS.length - 1)] ?? [];
  const sky = STAGES[stage]?.sky ?? "#c4b5fd";

  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = sim.current;
    const car = carRef.current;
    if (!car) return;
    const racing = phaseRef.current === "racing";

    // Slow traffic keeps moving once the race starts, so it has to be overtaken.
    const clock = racing ? s.time : 0;
    const busPos = BUSES.map((b) => {
      const t = b.t0 + BUS_SPEED * clock;
      return { p: trackPoint(t, b.offset), h: tangentHeading(t) };
    });
    busPos.forEach((b, i) => {
      const g = busRefs.current[i];
      if (g) { g.position.set(b.p.x, 0, b.p.z); g.rotation.y = b.h; }
    });

    if (racing) {
      const c = controls.state;
      const onGrass = roadOffset(s.x, s.z) > ROAD_W / 2 + 0.3;
      let maxV = onGrass ? 11 : 40;
      if (PUDDLES.some((p) => Math.hypot(p.x - s.x, p.z - s.z) < 2.8)) maxV *= 0.55;
      if (c.up) s.v += 24 * dt;
      else if (c.down) s.v -= (s.v > 0 ? 42 : 14) * dt;
      else s.v -= Math.sign(s.v) * Math.min(Math.abs(s.v), 9 * dt);
      if (s.v > maxV) s.v = Math.max(maxV, s.v - 40 * dt);
      s.v = Math.max(s.v, -10);
      const steer = (c.left ? 1 : 0) - (c.right ? 1 : 0);
      s.h += steer * 1.9 * dt * Math.min(Math.abs(s.v) / 10, 1) * Math.sign(s.v);
      s.x += Math.sin(s.h) * s.v * dt;
      s.z += Math.cos(s.h) * s.v * dt;
      s.time += dt;
      s.cd -= dt;

      TOKENS.forEach((t, i) => {
        if (!s.got.has(i) && Math.hypot(t.x - s.x, t.z - s.z) < 2) {
          s.got.add(i);
          s.tokens += 1;
          const m = tokenRefs.current[i];
          if (m) m.visible = false;
          onEvent("token");
        }
      });
      const hitCone = CONES.some((k) => Math.hypot(k.x - s.x, k.z - s.z) < 1.8);
      const hitBus = busPos.some((b) => Math.hypot(b.p.x - s.x, b.p.z - s.z) < 3.6);
      if (s.cd <= 0 && (hitCone || hitBus)) {
        s.v *= hitBus ? 0.2 : 0.25;
        s.cd = 0.7;
        onEvent("hit");
      }

      const th = trackAngle(s.x, s.z);
      const target = CHECKPOINTS[s.cp];
      if (s.cp < 3 && th >= target && th < target + 1) s.cp += 1;
      else if (s.cp === 3 && (th >= TWO_PI - 0.25 || th < 0.25)) {
        s.lapTimes.push(s.time - s.lapStart);
        s.lapStart = s.time;
        s.lap += 1;
        s.cp = 0;
        s.got.clear();
        s.gates.clear();
        tokenRefs.current.forEach((m) => { if (m) m.visible = true; });
        onEvent("lap");
        setStage(Math.min(s.lap, STAGES.length - 1));
        if (s.lap >= laps) {
          phaseRef.current = "finished";
          onFinish({ time: s.time, tokens: s.tokens, lapTimes: [...s.lapTimes], choices: [...s.choices] });
        }
      }

      // Question gates: the lane you drive through is your answer.
      const stageNow = Math.min(s.lap, STAGES.length - 1);
      let approaching: Question | null = null;
      for (const [gi, g] of GATE_ANGLES.entries()) {
        if (s.gates.has(gi)) continue;
        const diff = (g - th + TWO_PI) % TWO_PI;
        const q = QUESTIONS[stageNow]?.[gi];
        if (!q) continue;
        if (diff < 0.06 || diff > TWO_PI - 0.06) {
          s.gates.add(gi);
          const answer = isLeftLane(s.x, s.z) ? q.left : q.right;
          s.choices.push({ stage: stageNow, prompt: q.prompt, answer });
          s.lastChoice = answer;
          s.choiceUntil = s.time + 3;
          onEvent("gate");
        } else if (diff < 0.55) approaching = q;
      }

      s.hud += dt;
      if (s.hud > 0.1) {
        s.hud = 0;
        if (s.lastChoice && s.time > s.choiceUntil) s.lastChoice = null;
        onHud({
          speed: Math.abs(s.v) * 3, lap: Math.min(s.lap + 1, laps), time: s.time, tokens: s.tokens,
          lapTimes: [...s.lapTimes], stage: stageNow, gate: approaching, lastChoice: s.lastChoice,
        });
      }
    }

    car.position.set(s.x, 0, s.z);
    car.rotation.y = s.h;
    const fx = Math.sin(s.h);
    const fz = Math.cos(s.h);
    const want = new THREE.Vector3(s.x - fx * 11, 6, s.z - fz * 11);
    state.camera.position.lerp(want, 1 - Math.exp(-6 * dt));
    state.camera.lookAt(s.x + fx * 6, 1, s.z + fz * 6);
    tokenRefs.current.forEach((m) => { if (m?.visible) m.rotation.y += dt * 2.5; });
  });

  return (
    <>
      <color attach="background" args={[sky]} />
      <fog attach="fog" args={[sky, 50, 190]} />
      <ambientLight intensity={0.8} />
      <directionalLight position={[30, 50, 20]} intensity={1.4} />
      <Campus low={low} stage={stage} />
      <Road />
      {GATE_ANGLES.map((g, i) => {
        const q = questions[i];
        return q ? <Gate key={i} angle={g} q={q} /> : null;
      })}
      {BUSES.map((_, i) => (
        <group key={i} ref={(g) => { busRefs.current[i] = g; }}><Bus cfg={cfg} /></group>
      ))}
      {TOKENS.map((t, i) => (
        <mesh key={i} ref={(m) => { tokenRefs.current[i] = m; }} position={[t.x, 1.1, t.z]}>
          <octahedronGeometry args={[0.7]} />
          <meshStandardMaterial color="#4ade80" emissive="#16a34a" emissiveIntensity={0.6} />
        </mesh>
      ))}
      <group ref={carRef}>
        <mesh position={[0, 0.6, 0]}><boxGeometry args={[1.8, 0.7, 3.6]} /><meshStandardMaterial color="#7c3aed" /></mesh>
        <mesh position={[0, 1.15, -0.2]}><boxGeometry args={[1.5, 0.5, 1.8]} /><meshStandardMaterial color="#ede9fe" /></mesh>
        {([[-1, 1.2], [1, 1.2], [-1, -1.2], [1, -1.2]] as const).map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x * 0.95, 0.35, z]} rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.35, 0.35, 0.3, 12]} /><meshStandardMaterial color="#1f1b24" /></mesh>
        ))}
      </group>
    </>
  );
}
