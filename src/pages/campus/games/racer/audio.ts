let ctx: AudioContext | null = null;

// Short synth beeps; created lazily on a user gesture so browsers allow playback.
export function beep(freq: number, ms: number, enabled: boolean): void {
  if (!enabled || typeof AudioContext === "undefined") return;
  ctx ??= new AudioContext();
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.frequency.value = freq;
  gain.gain.value = 0.06;
  osc.connect(gain).connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + ms / 1000);
}

export type ControlStore = {
  state: { up: boolean; down: boolean; left: boolean; right: boolean };
  set: (k: "up" | "down" | "left" | "right", v: boolean) => void;
  reset: () => void;
};

// Plain mutable store read every frame by the game loop (no React re-render per keypress).
export function createControls(): ControlStore {
  const store: ControlStore = {
    state: { up: false, down: false, left: false, right: false },
    set: (k, v) => { store.state[k] = v; },
    reset: () => { store.state.up = false; store.state.down = false; store.state.left = false; store.state.right = false; },
  };
  return store;
}
