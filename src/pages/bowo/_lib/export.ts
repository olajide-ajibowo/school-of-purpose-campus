import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { SECTIONS } from "./sections.ts";

// Plain-text copy of the profile that the student can keep. AI observations stay labelled.
export function profileAsText(items: Doc<"bowoProfileItems">[]): string {
  const lines = ["My BOWO AI Discovery Profile", `Exported ${new Date().toLocaleDateString()}`, ""];
  for (const s of SECTIONS) {
    const rows = items.filter((i) => i.section === s.id);
    if (rows.length === 0) continue;
    lines.push(s.label.toUpperCase());
    for (const r of rows) lines.push(`- ${r.origin === "ai" ? "[BOWO AI observation, tentative] " : "[Reported by me] "}${r.text}`);
    lines.push("");
  }
  return lines.join("\n");
}

export function downloadText(name: string, text: string) {
  const url = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  URL.revokeObjectURL(url);
}
