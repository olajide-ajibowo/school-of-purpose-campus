// Remembers, on this device only, which class recordings a student has started or finished.
type Watch = { pos: number; done: boolean };
const key = (id: string) => `sop-watch-${id}`;

export function readWatch(id: string): Watch | null {
  try {
    const raw = window.localStorage.getItem(key(id));
    return raw ? (JSON.parse(raw) as Watch) : null;
  } catch {
    return null;
  }
}

export function saveWatch(id: string, w: Watch) {
  try {
    window.localStorage.setItem(key(id), JSON.stringify(w));
  } catch {
    // Storage can be blocked; the shelf then just shows "New".
  }
}
