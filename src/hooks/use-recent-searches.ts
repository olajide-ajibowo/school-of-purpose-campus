import { useState } from "react";

const KEY = "sop.recentSearches";
const MAX = 6;

function read(): string[] {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? "[]");
    return Array.isArray(raw) ? raw.filter((x): x is string => typeof x === "string").slice(0, MAX) : [];
  } catch {
    return [];
  }
}

// Recent searches stay on this device only.
export function useRecentSearches() {
  const [recent, setRecent] = useState<string[]>(read);
  const save = (next: string[]) => {
    setRecent(next);
    localStorage.setItem(KEY, JSON.stringify(next));
  };
  const add = (term: string) => {
    const t = term.trim();
    if (t.length < 2) return;
    save([t, ...recent.filter((r) => r.toLowerCase() !== t.toLowerCase())].slice(0, MAX));
  };
  const clear = () => save([]);
  return { recent, add, clear };
}
