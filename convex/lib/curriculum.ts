import { BOOKS, DETAILS, OUTLINE } from "./curriculumData.ts";

export type BookRef = { book?: string; ref: string };
export type Scripture = { ref: string; pending: boolean };

export type UnitSeed = {
  code: string;
  title: string;
  worksheet: boolean;
  learn: string;
  books: BookRef[];
  scriptures: Scripture[];
};
export type CourseSeed = { code: string; title: string; outcome: string; units: UnitSeed[] };
export type PhaseSeed = { number: number; level: number; name: string; tagline: string; intro: string; courses: CourseSeed[] };

const BOOK_ABBRS = BOOKS.map((b) => b.abbr);
const BOOK_PREFIX = new RegExp(`^(${BOOK_ABBRS.join("|")})\\b\\s*(.*)$`);

// "EIBP Preface, ch 1; PB ch 14" -> [{book: "EIBP", ref: "Preface, ch 1"}, {book: "PB", ref: "ch 14"}]
export function parseBooks(text: string): BookRef[] {
  return text
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((part) => {
      const m = part.match(BOOK_PREFIX);
      return m ? { book: m[1], ref: m[2]!.trim() } : { ref: part };
    });
}

// "Jer 1:5; Acts 2:17*" -> the asterisk marks a verse the school has not approved yet.
export function parseScriptures(text: string): Scripture[] {
  return text
    .split(";")
    .map((s) => s.trim())
    .filter(Boolean)
    .map((ref) => (ref.endsWith("*") ? { ref: ref.slice(0, -1).trim(), pending: true } : { ref, pending: false }));
}

export const formatBooks = (books: BookRef[]): string => books.map((b) => (b.book ? `${b.book} ${b.ref}`.trim() : b.ref)).join("; ");
export const formatScriptures = (s: Scripture[]): string => s.map((x) => (x.pending ? `${x.ref}*` : x.ref)).join("; ");

type Details = Pick<UnitSeed, "learn" | "books" | "scriptures">;

function parseDetails(text: string): Map<string, Details> {
  const out = new Map<string, Details>();
  for (const line of text.split("\n")) {
    const cols = line.split("|").map((c) => c.trim());
    if (cols.length !== 4) continue;
    const [code, learn, books, scriptures] = cols as [string, string, string, string];
    out.set(code, { learn, books: parseBooks(books), scriptures: parseScriptures(scriptures) });
  }
  return out;
}

const PHASE_RE = /^PHASE (\d+): (\w+) \((.+)\)$/;
const COURSE_RE = /^(\d)\.(\d) (.+)$/;
const LESSON_RE = /^(\d\.\d\.\d) (.+?)(\s*\[WORKSHEET\])?$/;

export function parseCurriculum(outline = OUTLINE, details = DETAILS): PhaseSeed[] {
  const extra = parseDetails(details);
  const phases: PhaseSeed[] = [];
  for (const raw of outline.split("\n")) {
    const line = raw.trim();
    if (!line) continue;
    const phase = phases[phases.length - 1];
    const course = phase?.courses[phase.courses.length - 1];
    let m: RegExpMatchArray | null;
    if ((m = line.match(PHASE_RE))) {
      const number = Number(m[1]);
      const name = m[2]!.charAt(0) + m[2]!.slice(1).toLowerCase();
      phases.push({ number, level: number * 100, name, tagline: m[3]!, intro: "", courses: [] });
    } else if (line.startsWith("Phase intro:") && phase) {
      phase.intro = line.slice("Phase intro:".length).trim();
    } else if (line.startsWith("Outcome:") && course) {
      const text = line.slice("Outcome:".length).trim();
      course.outcome = text.charAt(0).toUpperCase() + text.slice(1);
    } else if ((m = line.match(LESSON_RE)) && course) {
      const code = m[1]!;
      course.units.push({ code, title: m[2]!.trim(), worksheet: Boolean(m[3]), ...(extra.get(code) ?? { learn: "", books: [], scriptures: [] }) });
    } else if ((m = line.match(COURSE_RE)) && phase) {
      phase.courses.push({ code: `${m[1]}.${m[2]}`, title: m[3]!.trim(), outcome: "", units: [] });
    }
  }
  return phases;
}

// Phase number comes from the first digit of any code ("2.3.5" -> 2 -> level 200).
export const levelOfCode = (code: string): number => Number(code.split(".")[0]) * 100;

// Lesson codes sort numerically, so 1.1.10 would follow 1.1.9.
export function compareCodes(a: string, b: string): number {
  const pa = a.split(".").map(Number);
  const pb = b.split(".").map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (d !== 0) return d;
  }
  return 0;
}
