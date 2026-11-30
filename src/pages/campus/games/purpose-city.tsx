import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { Bike, Car, Navigation, Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { useBest } from "./_lib/use-best.ts";
import { beep, createControls, type ControlStore } from "./racer/audio.ts";
import { GRID, HALF, SIZE, TOWER, getCity, roadLine } from "./city/city-map.ts";
import { planMissions, warningsFrom } from "./city/missions.ts";
import type { CityEvent, CityHud, CityPhase, Ride } from "./city/city-scene.tsx";

const CityCanvas = lazy(() => import("./city/city-canvas.tsx"));

type Key = "up" | "down" | "left" | "right";
const fmt = (s: number) => `${Math.floor(s / 60)}:${Math.floor(s % 60).toString().padStart(2, "0")}`;

function PadButton({ label, ctl, k, controls }: { label: string; ctl: string; k: Key; controls: ControlStore }) {
  const set = (v: boolean) => controls.set(k, v);
  return (
    <button
      type="button"
      aria-label={ctl}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); set(true); }}
      onPointerUp={() => set(false)}
      onPointerCancel={() => set(false)}
      onContextMenu={(e) => e.preventDefault()}
      className="flex h-16 w-20 cursor-pointer touch-none select-none items-center justify-center rounded-2xl border bg-card/80 text-sm font-semibold backdrop-blur active:bg-primary active:text-primary-foreground"
    >
      {label}
    </button>
  );
}

// Small overhead map: roads, districts, the current target and you.
function MiniMap({ hud, target, color }: { hud: CityHud; target: { x: number; z: number } | null; color: string }) {
  const city = getCity();
  const S = 110;
  const sx = (x: number) => ((x + HALF) / SIZE) * S;
  const sz = (z: number) => S - ((z + HALF) / SIZE) * S;
  return (
    <svg width={S} height={S} viewBox={`0 0 ${S} ${S}`} className="rounded-xl border border-white/30 bg-black/45" aria-hidden="true">
      {Array.from({ length: GRID + 1 }, (_, i) => roadLine(i)).map((r) => (
        <g key={r} stroke="#a1a1aa" strokeWidth={1.4}>
          <line x1={sx(r)} y1={0} x2={sx(r)} y2={S} />
          <line x1={0} y1={sz(r)} x2={S} y2={sz(r)} />
        </g>
      ))}
      {city.landmarks.map((l) => <circle key={l.id} cx={sx(l.x)} cy={sz(l.z)} r={3} fill={l.color} />)}
      <rect x={sx(TOWER.x) - 3} y={sz(TOWER.z) - 3} width={6} height={6} fill="#facc15" />
      {target && <circle cx={sx(target.x)} cy={sz(target.z)} r={5} fill="none" stroke={color} strokeWidth={2} />}
      <g transform={`translate(${sx(hud.x)} ${sz(hud.z)}) rotate(${(-hud.heading * 180) / Math.PI + 180})`}>
        <path d="M0 -5 L3.5 4 L0 2 L-3.5 4 Z" fill="#fff" stroke="#111" strokeWidth={0.6} />
      </g>
    </svg>
  );
}

function Leaderboard() {
  const rows = useQuery(api.games.cityLeaderboard, {});
  if (!rows || rows.length === 0) return null;
  return (
    <div className="rounded-2xl border bg-card p-4 text-left">
      <p className="mb-2 text-sm font-semibold">Top Purpose City scores</p>
      <ol className="space-y-1 text-sm">
        {rows.map((r, i) => <li key={r._id} className="flex justify-between"><span>{i + 1}. {r.name}</span><span className="tabular-nums">{r.best}</span></li>)}
      </ol>
    </div>
  );
}

export default function PurposeCity() {
  const blueprint = useQuery(api.blueprint.getMine, {});
  const city = getCity();
  const items = blueprint?.items ?? null;
  const plan = useMemo(() => planMissions(items, city.landmarks), [items, city]);
  const warnings = useMemo(() => warningsFrom(items), [items]);
  const [phase, setPhaseState] = useState<CityPhase>("menu");
  const phaseRef = useRef<CityPhase>("menu");
  const [controls] = useState(createControls);
  const [ride, setRide] = useState<Ride>("car");
  const [low, setLow] = useState(false);
  const [sound, setSound] = useState(true);
  const [run, setRun] = useState(0);
  const [started, setStarted] = useState(false);
  const [hud, setHud] = useState<CityHud | null>(null);
  const [result, setResult] = useState<{ score: number; time: number } | null>(null);
  const { best, save } = useBest("city");

  const setPhase = useCallback((p: CityPhase) => { phaseRef.current = p; setPhaseState(p); }, []);
  const start = () => {
    controls.reset();
    setHud(null); setResult(null); setRun((r) => r + 1); setStarted(true); setPhase("driving");
    beep(660, 150, sound);
  };
  const onEvent = useCallback((e: CityEvent) => {
    const tone: Record<CityEvent, [number, number]> = { spark: [990, 90], hit: [120, 220], hazard: [200, 300], mission: [760, 260], finish: [1200, 600] };
    beep(tone[e][0], tone[e][1], sound);
  }, [sound]);
  const onFinish = useCallback((score: number, time: number) => {
    setResult({ score, time }); setPhase("finished"); save(Math.min(100000, Math.round(score)));
  }, [save, setPhase]);

  // Keys are read from the whole window while a drive is on, so the page never scrolls instead of steering.
  useEffect(() => {
    if (!started) return;
    const map: Record<string, Key> = { ArrowUp: "up", w: "up", W: "up", ArrowDown: "down", s: "down", S: "down", ArrowLeft: "left", a: "left", A: "left", ArrowRight: "right", d: "right", D: "right" };
    const handle = (down: boolean) => (e: KeyboardEvent) => {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.isContentEditable)) return;
      const k = map[e.key];
      if (k) { e.preventDefault(); controls.set(k, down); }
      if (down && e.key === "Escape") {
        const p = phaseRef.current;
        if (p === "driving" || p === "paused") setPhase(p === "driving" ? "paused" : "driving");
      }
    };
    const onDown = handle(true);
    const onUp = handle(false);
    const onBlur = () => controls.reset();
    window.addEventListener("keydown", onDown);
    window.addEventListener("keyup", onUp);
    window.addEventListener("blur", onBlur);
    return () => { window.removeEventListener("keydown", onDown); window.removeEventListener("keyup", onUp); window.removeEventListener("blur", onBlur); };
  }, [started, controls, setPhase]);

  const mission = hud ? plan.missions[Math.min(hud.mission, plan.missions.length - 1)] : plan.missions[0];
  const arrow = hud && mission ? Math.atan2(mission.target.x - hud.x, mission.target.z - hud.z) - hud.heading : 0;

  return (
    <div className="mx-auto max-w-3xl space-y-3">
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border bg-muted sm:aspect-video">
        {started && (
          <Suspense fallback={<Skeleton className="size-full" />}>
            <CityCanvas key={run} city={city} phaseRef={phaseRef} controls={controls} ride={ride} low={low} missions={plan.missions} warnings={warnings} onHud={setHud} onEvent={onEvent} onFinish={onFinish} />
          </Suspense>
        )}

        {started && hud && phase !== "finished" && (
          <>
            <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3 text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.7)]">
              <div className="max-w-[60%] rounded-xl bg-black/45 p-2">
                <p className="text-[11px] uppercase tracking-wider opacity-80">Mission {Math.min(hud.mission + 1, plan.missions.length)} of {plan.missions.length}</p>
                <p className="text-sm font-semibold leading-tight">{mission?.title}</p>
                <p className="mt-0.5 line-clamp-2 text-xs opacity-90">{mission?.detail}</p>
              </div>
              <div className="text-right text-xs font-semibold">
                <p className="text-lg tabular-nums">{hud.score}</p>
                <p>score</p>
                <p className="mt-1 tabular-nums">{fmt(hud.time)}</p>
              </div>
            </div>
            <div className="pointer-events-none absolute bottom-3 left-3"><MiniMap hud={hud} target={mission?.target ?? null} color={mission?.color ?? "#fff"} /></div>
            <div className="pointer-events-none absolute bottom-3 right-3 flex flex-col items-center gap-1 rounded-xl bg-black/45 p-2 text-white">
              <Navigation className="size-8" style={{ transform: `rotate(${(-arrow * 180) / Math.PI}deg)`, color: mission?.color }} />
              <span className="text-xs tabular-nums">{Math.round(hud.distance)} m</span>
              <span className="text-xs tabular-nums">{Math.round(hud.speed)} km/h</span>
            </div>
            {hud.message && <div className="pointer-events-none absolute inset-x-6 top-28 rounded-xl bg-primary/90 p-2 text-center text-sm font-medium text-primary-foreground">{hud.message}</div>}
            <div className="absolute right-3 top-24 flex gap-2 sm:top-20">
              <Button size="icon" variant="secondary" aria-label="Pause" onClick={() => setPhase(phase === "driving" ? "paused" : "driving")}>{phase === "driving" ? <Pause /> : <Play />}</Button>
              <Button size="icon" variant="secondary" aria-label="Toggle sound" onClick={() => setSound((v) => !v)}>{sound ? <Volume2 /> : <VolumeX />}</Button>
            </div>
          </>
        )}

        {phase === "menu" && (
          <div className="brand-surface absolute inset-0 flex flex-col items-center justify-center gap-4 overflow-y-auto bg-gradient-to-b from-primary/90 to-primary p-6 text-center text-primary-foreground">
            <h2 className="font-serif text-3xl font-semibold">Purpose City</h2>
            <p className="max-w-md text-sm opacity-90">
              Drive or ride through an open city. Your missions come from your Prophetic Blueprint: go to your calling, carry out your assignments, meet your destiny helper, serve your people and reach Purpose Tower. Collect gold sparks and stay out of the red destiny-warning zones.
            </p>
            {blueprint === undefined ? <Skeleton className="h-5 w-48 bg-white/30" /> : !plan.personal && (
              <p className="max-w-md rounded-xl bg-white/15 p-2 text-xs">You have not filled in your blueprint yet, so you'll get starter missions. <Link to="/blueprint" className="font-semibold underline">Fill in your blueprint</Link> to make the city yours.</p>
            )}
            <ToggleGroup type="single" aria-label="Choose your ride" value={ride} onValueChange={(v) => v && setRide(v as Ride)}>
              <ToggleGroupItem value="car"><Car className="size-4" /> Car</ToggleGroupItem>
              <ToggleGroupItem value="bike"><Bike className="size-4" /> Bike</ToggleGroupItem>
            </ToggleGroup>
            <ToggleGroup type="single" aria-label="Graphics quality" value={low ? "low" : "high"} onValueChange={(v) => v && setLow(v === "low")}>
              <ToggleGroupItem value="high">High quality</ToggleGroupItem>
              <ToggleGroupItem value="low">Fast (phones)</ToggleGroupItem>
            </ToggleGroup>
            <Button size="lg" variant="secondary" onClick={start}><Play /> Start driving</Button>
            {best !== null && <p className="text-xs">Your best score: {best}</p>}
          </div>
        )}

        {phase === "paused" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/50 text-white">
            <p className="font-serif text-2xl">Paused</p>
            <Button onClick={() => setPhase("driving")}><Play /> Resume</Button>
            <Button variant="secondary" onClick={start}><RotateCcw /> Restart</Button>
            <Button variant="ghost" className="text-white" onClick={() => { setStarted(false); setPhase("menu"); }}>Change ride</Button>
          </div>
        )}

        {phase === "finished" && result && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 overflow-y-auto bg-gradient-to-b from-black/70 to-primary/90 p-6 text-center text-white">
            <p className="text-xs uppercase tracking-[0.25em] text-amber-300">You reached Purpose Tower</p>
            {plan.purpose ? (
              <p className="max-w-md font-serif text-xl leading-snug sm:text-2xl">"{plan.purpose}"</p>
            ) : (
              <p className="max-w-md font-serif text-xl">Your purpose is waiting to be written. Start your blueprint and come back.</p>
            )}
            <p className="text-3xl font-semibold tabular-nums">{result.score} points</p>
            <p className="text-sm opacity-90">Time {fmt(result.time)} · {hud?.sparks ?? 0} sparks collected</p>
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={start}><RotateCcw /> Drive again</Button>
              <Button variant="secondary" asChild><Link to="/blueprint">Open my blueprint</Link></Button>
            </div>
          </div>
        )}
      </div>

      {(phase === "driving" || phase === "paused") && (
        <div className="flex items-end justify-between px-2 md:hidden">
          <div className="flex gap-2">
            <PadButton label="Left" ctl="Steer left" k="left" controls={controls} />
            <PadButton label="Right" ctl="Steer right" k="right" controls={controls} />
          </div>
          <div className="flex flex-col gap-2">
            <PadButton label="Gas" ctl="Accelerate" k="up" controls={controls} />
            <PadButton label="Brake" ctl="Brake or reverse" k="down" controls={controls} />
          </div>
        </div>
      )}
      <p className="hidden text-center text-xs text-muted-foreground md:block">Arrow keys or WASD to drive. Follow the arrow and the gold beacon. Esc to pause.</p>
      <Leaderboard />
    </div>
  );
}
