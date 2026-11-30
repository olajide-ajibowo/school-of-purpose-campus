import { lazy, Suspense, useCallback, useRef, useState } from "react";
import { useQuery } from "convex/react";
import { Pause, Play, RotateCcw, Volume2, VolumeX } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { useBest } from "./_lib/use-best.ts";
import { beep, createControls, type ControlStore } from "./racer/audio.ts";
import { STAGES } from "./racer/track.ts";
import type { Controls, Hud, Phase, RaceResult } from "./racer/race-scene.tsx";

const RaceCanvas = lazy(() => import("./racer/race-canvas.tsx"));

const LAPS = 4; // one lap per learning stage
const IDLE: Hud = { speed: 0, lap: 1, time: 0, tokens: 0, lapTimes: [], stage: 0, gate: null, lastChoice: null };
const fmt = (s: number) => `${Math.floor(s / 60)}:${(s % 60).toFixed(2).padStart(5, "0")}`;

function PadButton({ label, ctl, k, controls }: { label: string; ctl: string; k: keyof Controls; controls: ControlStore }) {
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

function Leaderboard() {
  const rows = useQuery(api.games.racerLeaderboard, {});
  if (!rows || rows.length === 0) return null;
  return (
    <div className="rounded-2xl border bg-card p-4 text-left">
      <p className="mb-2 text-sm font-semibold">Fastest races</p>
      <ol className="space-y-1 text-sm">
        {rows.map((r, i) => (
          <li key={r._id} className="flex justify-between"><span>{i + 1}. {r.name}</span><span className="tabular-nums">{fmt(r.best / 100)}</span></li>
        ))}
      </ol>
    </div>
  );
}

export default function PurposeRacer() {
  const [phase, setPhaseState] = useState<Phase>("menu");
  const phaseRef = useRef<Phase>("menu");
  const [controls] = useState(createControls);
  const [hud, setHud] = useState<Hud>(IDLE);
  const [count, setCount] = useState(3);
  const [result, setResult] = useState<RaceResult | null>(null);
  const [low, setLow] = useState(false);
  const [sound, setSound] = useState(true);
  const [run, setRun] = useState(0);
  const { best, save } = useBest("racer");

  const setPhase = useCallback((p: Phase) => { phaseRef.current = p; setPhaseState(p); }, []);

  const start = () => {
    controls.reset();
    setHud(IDLE); setResult(null); setRun((r) => r + 1); setPhase("countdown");
    let n = 3;
    setCount(n);
    beep(440, 150, sound);
    const id = window.setInterval(() => {
      n -= 1;
      setCount(n);
      if (n > 0) beep(440, 150, sound);
      else {
        window.clearInterval(id);
        beep(880, 350, sound);
        setPhase("racing");
      }
    }, 900);
  };

  const onEvent = useCallback((k: "token" | "hit" | "lap" | "gate") => {
    beep(k === "token" ? 990 : k === "hit" ? 120 : k === "gate" ? 520 : 660, k === "hit" ? 200 : 120, sound);
  }, [sound]);

  const onFinish = useCallback((r: RaceResult) => {
    setResult(r); setPhaseState("finished");
    // Tokens shave a little off the ranked time; stored in hundredths of a second.
    save(Math.max(1, Math.round((r.time - r.tokens * 0.5) * 100)));
    beep(1200, 500, sound);
  }, [save, sound]);

  const keys = (down: boolean) => (e: React.KeyboardEvent) => {
    const map: Record<string, keyof Controls> = { ArrowUp: "up", w: "up", ArrowDown: "down", s: "down", ArrowLeft: "left", a: "left", ArrowRight: "right", d: "right" };
    const k = map[e.key];
    if (k) { e.preventDefault(); controls.set(k, down); }
    if (down && e.key === "Escape" && (phase === "racing" || phase === "paused")) setPhase(phase === "racing" ? "paused" : "racing");
  };

  const active = phase !== "menu";
  return (
    <div className="mx-auto max-w-2xl space-y-3" tabIndex={0} onKeyDown={keys(true)} onKeyUp={keys(false)}>
      <div className="relative aspect-[4/5] w-full overflow-hidden rounded-3xl border bg-muted sm:aspect-video">
        {active && (
          <Suspense fallback={<Skeleton className="size-full" />}>
            <RaceCanvas key={run} phaseRef={phaseRef} controls={controls} laps={LAPS} low={low} onHud={setHud} onEvent={onEvent} onFinish={onFinish} />
          </Suspense>
        )}

        {active && (
          <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between p-3 text-xs font-semibold text-white [text-shadow:0_1px_3px_rgb(0_0_0/0.6)]">
            <div>Stage {hud.lap}/{LAPS}: {STAGES[hud.stage]?.name}<br />Tokens {hud.tokens}</div>
            <div className="text-center text-lg tabular-nums">{fmt(hud.time)}</div>
            <div className="text-right text-lg tabular-nums">{Math.round(hud.speed)}<span className="text-xs"> km/h</span></div>
          </div>
        )}

        {phase === "racing" && hud.gate && (
          <div className="pointer-events-none absolute inset-x-3 top-16 rounded-xl bg-black/60 p-2 text-center text-white">
            <p className="text-sm font-semibold">{hud.gate.prompt}</p>
            <p className="text-xs"><span className="text-violet-300">Outer lane: {hud.gate.left}</span> · <span className="text-green-300">Inner lane: {hud.gate.right}</span></p>
          </div>
        )}
        {phase === "racing" && hud.lastChoice && (
          <div className="pointer-events-none absolute inset-x-3 top-16 rounded-xl bg-primary p-2 text-center text-sm text-primary-foreground">You chose: {hud.lastChoice}</div>
        )}

        {phase === "racing" || phase === "paused" ? (
          <div className="absolute right-3 top-14 flex gap-2">
            <Button size="icon" variant="secondary" aria-label="Pause" onClick={() => setPhase(phase === "racing" ? "paused" : "racing")}>
              {phase === "racing" ? <Pause /> : <Play />}
            </Button>
            <Button size="icon" variant="secondary" aria-label="Toggle sound" onClick={() => setSound((s) => !s)}>{sound ? <Volume2 /> : <VolumeX />}</Button>
          </div>
        ) : null}

        {phase === "countdown" && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/20 font-serif text-8xl font-bold text-white">{count > 0 ? count : "GO"}</div>
        )}

        {phase === "menu" && (
          <div className="brand-surface absolute inset-0 flex flex-col items-center justify-center gap-4 bg-gradient-to-b from-primary/90 to-primary p-6 text-center text-primary-foreground">
            <h2 className="font-serif text-3xl font-semibold">Purpose Racer</h2>
            <p className="max-w-sm text-sm opacity-90">Four laps, one for each stage: Awaken, Discover, Become, Deploy. Steer through the purple or green side of each question gate to give your answer. Collect tokens, dodge cones and slow buses, and avoid puddles.</p>
            <ToggleGroup type="single" aria-label="Graphics quality" value={low ? "low" : "high"} onValueChange={(v) => v && setLow(v === "low")}>
              <ToggleGroupItem value="high">High quality</ToggleGroupItem>
              <ToggleGroupItem value="low">Fast (phones)</ToggleGroupItem>
            </ToggleGroup>
            <Button size="lg" variant="secondary" onClick={start}><Play /> Start race</Button>
            {best !== null && <p className="text-xs">Your best: {fmt(best / 100)}</p>}
          </div>
        )}

        {phase === "paused" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-black/50 text-white">
            <p className="font-serif text-2xl">Paused</p>
            <Button onClick={() => setPhase("racing")}><Play /> Resume</Button>
            <Button variant="secondary" onClick={start}><RotateCcw /> Restart</Button>
          </div>
        )}

        {phase === "finished" && result && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/60 p-4 text-center text-white">
            <p className="font-serif text-3xl">Finish!</p>
            <p className="text-2xl tabular-nums">{fmt(result.time)}</p>
            <p className="text-sm">Tokens collected: {result.tokens}. Ranked time: {fmt(Math.max(0.01, result.time - result.tokens * 0.5))}</p>
            <div className="max-h-32 w-full max-w-sm overflow-y-auto rounded-xl bg-white/10 p-2 text-left text-xs">
              <p className="mb-1 font-semibold">Your reflections</p>
              {result.choices.map((c, i) => <p key={i}><span className="opacity-70">{STAGES[c.stage]?.name}: {c.prompt}</span> {c.answer}</p>)}
            </div>
            <p className="text-xs opacity-80">Laps: {result.lapTimes.map(fmt).join("  ·  ")}</p>
            <Button onClick={start}><RotateCcw /> Race again</Button>
          </div>
        )}
      </div>

      {(phase === "racing" || phase === "paused") && (
        <div className="flex items-end justify-between px-2 md:hidden">
          <div className="flex gap-2">
            <PadButton label="Left" ctl="Steer left" k="left" controls={controls} />
            <PadButton label="Right" ctl="Steer right" k="right" controls={controls} />
          </div>
          <div className="flex flex-col gap-2">
            <PadButton label="Gas" ctl="Accelerate" k="up" controls={controls} />
            <PadButton label="Brake" ctl="Brake" k="down" controls={controls} />
          </div>
        </div>
      )}
      <p className="hidden text-center text-xs text-muted-foreground md:block">Arrow keys or WASD to drive. Esc to pause. Click the game first so it receives the keys.</p>
      <Leaderboard />
    </div>
  );
}
