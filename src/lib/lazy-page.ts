import { lazy, type ComponentType } from "react";

const RELOAD_KEY = "sop:chunk-reload";

type Loader<T> = () => Promise<{ default: T }>;

// Loads a page on demand. After a new release the old files are gone, so a failed load
// reloads the page once to fetch the latest version instead of showing a blank screen.
export function lazyPage<T extends ComponentType>(load: Loader<T>) {
  return lazy(async () => {
    try {
      const mod = await load();
      sessionStorage.removeItem(RELOAD_KEY);
      return mod;
    } catch (error) {
      if (!sessionStorage.getItem(RELOAD_KEY)) {
        sessionStorage.setItem(RELOAD_KEY, "1");
        window.location.reload();
        // Never resolves; the reload takes over.
        return new Promise<{ default: T }>(() => undefined);
      }
      throw error;
    }
  });
}

type Connection = { saveData?: boolean; effectiveType?: string };

// Downloads the most-used pages in the background once the app is idle, so tapping them later
// opens instantly. Skipped when the person has data saver on or a very slow connection.
export function prefetchWhenIdle(loaders: Array<() => Promise<unknown>>) {
  const connection = (navigator as Navigator & { connection?: Connection }).connection;
  if (connection?.saveData || /(^|-)2g$/.test(connection?.effectiveType ?? "")) return;
  const run = () => {
    // One at a time so background downloads never compete with what the person is doing.
    loaders.reduce<Promise<unknown>>((chain, load) => chain.then(() => load().catch(() => undefined)), Promise.resolve());
  };
  if ("requestIdleCallback" in window) window.requestIdleCallback(run, { timeout: 4000 });
  else setTimeout(run, 2500);
}
