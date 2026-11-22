export const KINDS = [
  { value: "ebook", label: "Book" },
  { value: "pdf", label: "PDF" },
  { value: "note", label: "Notes" },
  { value: "article", label: "Article" },
  { value: "video", label: "Video" },
  { value: "audio", label: "Audio" },
  { value: "link", label: "Link" },
] as const;

export type Kind = (typeof KINDS)[number]["value"];

export function kindLabel(kind: Kind): string {
  return KINDS.find((k) => k.value === kind)?.label ?? kind;
}

export const ACCESS = [
  { value: "members", label: "Free (everyone signed in)" },
  { value: "pass", label: "Campus Pass (paid members)" },
  { value: "enrolled", label: "Enrolled students only" },
  { value: "staff", label: "Staff only" },
] as const;

export type Access = (typeof ACCESS)[number]["value"];
