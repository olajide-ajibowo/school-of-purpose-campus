// The Chapel's study data is served as static files from the website (/chapel/data),
// so reading the Bible and commentaries costs nothing on the backend.
export type BookInfo = { osis: string; name: string; chapters: number; testament: "ot" | "nt" };
export type CommentaryInfo = { id: string; name: string; author: string; year: number; chapters: number };
export type Catalogue = { books: BookInfo[]; translations: { id: string; name: string }[]; commentaries: CommentaryInfo[] };
export type Chapter = {
  book: string; osis: string; chapter: number; verses: number;
  kjv: string[]; web: string[];
  xref: Record<string, string[]>;
  c: Record<string, { v: number; h: string }[]>;
};

const BASE = "/chapel/data";
const cache = new Map<string, Promise<unknown>>();
function get<T>(path: string): Promise<T> {
  if (!cache.has(path)) {
    cache.set(path, fetch(`${BASE}/${path}`).then((r) => {
      if (!r.ok || !(r.headers.get("content-type") ?? "").includes("json")) throw new Error("not found");
      return r.json();
    }).catch((e) => { cache.delete(path); throw e; }));
  }
  return cache.get(path) as Promise<T>;
}
export const loadCatalogue = () => get<Catalogue>("index.json");
export const loadChapter = (osis: string, chapter: number) => get<Chapter>(`${osis}/${chapter}.json`);

// The commentary entry that covers a verse: the last entry at or before it (entries often cover a passage).
export function entryFor(entries: { v: number; h: string }[] | undefined, verse: number) {
  if (!entries?.length) return null;
  let found: { v: number; h: string } | null = null;
  for (const e of entries) { if (e.v <= verse && e.v > 0) found = e; }
  return found;
}

// Keeps only the few tags the build allows, so commentary text can never run scripts or load anything.
const ALLOWED = new Set(["I", "B", "SUP", "H4", "BR", "A"]);
export function safeHtml(html: string): string {
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  const walk = (el: Element) => {
    for (const child of Array.from(el.children)) {
      if (!ALLOWED.has(child.tagName)) { child.replaceWith(...Array.from(child.childNodes)); continue; }
      for (const attr of Array.from(child.attributes)) if (attr.name !== "data-ref") child.removeAttribute(attr.name);
      walk(child);
    }
  };
  const root = doc.body.firstElementChild!;
  walk(root);
  return root.innerHTML;
}

// Turns a reference such as "Gen.1.1", "John.3.16-John.3.18" or "Joh 3:16" into book, chapter and verse.
const ALIASES: Record<string, string> = {};
export function registerBooks(books: BookInfo[]) {
  for (const b of books) {
    ALIASES[b.osis.toLowerCase()] = b.osis;
    ALIASES[b.name.toLowerCase().replace(/\s+/g, "")] = b.osis;
    ALIASES[b.name.toLowerCase().replace(/\s+/g, "").slice(0, 3)] ??= b.osis;
  }
}
export function parseRef(ref: string): { osis: string; chapter: number; verse: number } | null {
  const first = ref.split(/[-;,]/)[0].trim();
  let m = first.match(/^([1-3]?[A-Za-z]+)\.(\d+)\.(\d+)/);
  if (!m) m = first.match(/^([1-3]?\s?[A-Za-z]+)\.?\s+(\d+):(\d+)/);
  if (!m) return null;
  const key = m[1].toLowerCase().replace(/\s+/g, "");
  const osis = ALIASES[key] ?? ALIASES[key.slice(0, 3)];
  return osis ? { osis, chapter: Number(m[2]), verse: Number(m[3]) } : null;
}
