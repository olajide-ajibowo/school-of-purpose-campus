// File-name rules for the Curriculum Uploads tool. Shared by the browser preview and the server.
// Lesson files: "1.1.1-video.mp4", "1.1.1_note.txt", "1.1.1-NOTE-final.pdf" (anything after the type word is ignored).
// Course resources: "1.2-resource-clean-sheet.pdf".

export type UploadKind = "video" | "noteText" | "notePdf" | "resource";

export const RESOURCE_SLOTS = {
  "clean-sheet": { label: "Clean sheet", courses: ["1.2", "4.4"] },
  "sample-blueprint": { label: "Sample blueprint", courses: ["2.1", "2.5", "4.4"] },
  "routine-audit": { label: "Routine audit", courses: ["3.3"] },
  "defence-rubric": { label: "Defence rubric", courses: ["4.4"] },
} as const;
export type ResourceSlot = keyof typeof RESOURCE_SLOTS;

export const slotsForCourse = (code: string): ResourceSlot[] =>
  (Object.keys(RESOURCE_SLOTS) as ResourceSlot[]).filter((s) => (RESOURCE_SLOTS[s].courses as readonly string[]).includes(code));

const VIDEO_EXT = ["mp4", "mov", "m4v", "webm"];
const RESOURCE_EXT = ["pdf", "doc", "docx", "xlsx", "pptx", "png", "jpg", "jpeg"];

export type ParsedName =
  | { ok: true; kind: Exclude<UploadKind, "resource">; code: string; ext: string }
  | { ok: true; kind: "resource"; code: string; slot: ResourceSlot; ext: string }
  | { ok: false; code: string | null; problem: string };

const LESSON_RE = /^(\d+\.\d+\.\d+)[-_ ](video|notes?|worksheet)(?:[-_ ].*)?$/i;
const RESOURCE_RE = /^(\d+\.\d+)[-_ ]resources?[-_ ](.+)$/i;

// The slot name only needs to start with a known slot, so "clean-sheet-v2" still matches.
function matchSlot(rest: string): ResourceSlot | null {
  const norm = rest.toLowerCase().replace(/[_ ]+/g, "-");
  return (Object.keys(RESOURCE_SLOTS) as ResourceSlot[]).find((s) => norm === s || norm.startsWith(`${s}-`)) ?? null;
}

export function parseUploadName(fileName: string): ParsedName {
  // Files inside a ZIP keep their folder path. Only the file name counts.
  const base = fileName.split(/[\\/]/).pop() ?? fileName;
  const dot = base.lastIndexOf(".");
  if (dot <= 0) return { ok: false, code: null, problem: "No file type at the end of the name (e.g. .mp4)" };
  const stem = base.slice(0, dot).trim();
  const ext = base.slice(dot + 1).toLowerCase();

  const lesson = stem.match(LESSON_RE);
  if (lesson) {
    const code = lesson[1]!;
    const word = lesson[2]!.toLowerCase();
    if (word === "video") {
      return VIDEO_EXT.includes(ext) ? { ok: true, kind: "video", code, ext } : { ok: false, code, problem: `A video must be ${VIDEO_EXT.join(", ")}` };
    }
    if (ext === "txt") return { ok: true, kind: "noteText", code, ext };
    if (ext === "pdf") return { ok: true, kind: "notePdf", code, ext };
    return { ok: false, code, problem: "Notes must be a .txt or .pdf file" };
  }

  const res = stem.match(RESOURCE_RE);
  if (res) {
    const code = res[1]!;
    const slot = matchSlot(res[2]!);
    if (!slot) return { ok: false, code, problem: `Unknown resource. Use one of: ${Object.keys(RESOURCE_SLOTS).join(", ")}` };
    if (!slotsForCourse(code).includes(slot)) return { ok: false, code, problem: `Course ${code} has no "${RESOURCE_SLOTS[slot].label}" slot` };
    if (!RESOURCE_EXT.includes(ext)) return { ok: false, code, problem: `Resources must be ${RESOURCE_EXT.join(", ")}` };
    return { ok: true, kind: "resource", code, slot, ext };
  }

  const code = stem.match(/^(\d+\.\d+(?:\.\d+)?)/)?.[1] ?? null;
  return { ok: false, code, problem: "Name not recognised. Use e.g. 1.1.1-video.mp4, 1.1.1-note.pdf or 1.2-resource-clean-sheet.pdf" };
}

export const KIND_LABEL: Record<UploadKind, string> = {
  video: "Video",
  noteText: "Notes (text)",
  notePdf: "Notes (PDF)",
  resource: "Course resource",
};
