import { BLUEPRINT_ITEMS } from "./items.ts";

const esc = (s: string): string =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// Opens a clean printable page (the browser's Print dialog can also save it as a PDF).
export function printBlueprint(items: Record<string, string>, name: string): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  const body = BLUEPRINT_ITEMS.map((b, i) =>
    `<h2>${i + 1}. ${esc(b.title)}</h2><p class="def">${esc(b.definition)}</p><p>${esc(items[b.key]?.trim() || "Not yet written").replace(/\n/g, "<br>")}</p>`,
  ).join("");
  w.document.write(
    `<!doctype html><html><head><title>My Blueprint</title><style>body{font-family:Georgia,serif;max-width:720px;margin:2rem auto;padding:0 1rem;color:#222}h1{font-size:28px}h2{font-size:18px;margin-top:1.5rem}.def{font-style:italic;color:#555}</style></head><body><h1>My Blueprint</h1><p>${esc(name)}</p>${body}</body></html>`,
  );
  w.document.close();
  w.focus();
  w.print();
  return true;
}

export function downloadBlueprintText(items: Record<string, string>): void {
  const text = BLUEPRINT_ITEMS.map((b, i) => `${i + 1}. ${b.title.toUpperCase()}\n${b.definition}\n\n${items[b.key] ?? ""}\n`).join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([`MY BLUEPRINT\n\n${text}`], { type: "text/plain" }));
  a.download = "my-blueprint.txt";
  a.click();
  URL.revokeObjectURL(a.href);
}
