import { BookOpenText, FileText, GitBranch, Headphones, HeartHandshake, NotebookPen, ScrollText, Video, type LucideIcon } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";

export type LessonKind = Doc<"lessons">["kind"];

type KindInfo = { value: LessonKind; label: string; hint: string; icon: LucideIcon; media: "required" | "optional" };

// Plain-language names for each lesson type, shown to staff instead of the stored values.
export const LESSON_KINDS: KindInfo[] = [
  { value: "reading", label: "Reading", hint: "Written teaching students read", icon: BookOpenText, media: "optional" },
  { value: "video", label: "Video", hint: "Upload a video or paste a link", icon: Video, media: "required" },
  { value: "audio", label: "Audio", hint: "A recorded teaching or podcast", icon: Headphones, media: "required" },
  { value: "slides", label: "Slides or PDF", hint: "A deck or document to open", icon: FileText, media: "required" },
  { value: "scripture", label: "Scripture study", hint: "Bible passages to study", icon: ScrollText, media: "optional" },
  { value: "flowchart", label: "Step-by-step", hint: "Ideas revealed one step at a time", icon: GitBranch, media: "optional" },
  { value: "worksheet", label: "Worksheet", hint: "Prompts students work through", icon: NotebookPen, media: "optional" },
  { value: "reflection", label: "Reflection and prayer", hint: "A closing prayer or commitment", icon: HeartHandshake, media: "optional" },
];

export function kindInfo(kind: LessonKind): KindInfo {
  return LESSON_KINDS.find((k) => k.value === kind) ?? LESSON_KINDS[0]!;
}
