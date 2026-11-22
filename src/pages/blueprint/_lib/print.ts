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

// The framed blueprint document, printed on its own page (or saved as a PDF from the Print dialog).
export function printBlueprintDocument(items: Record<string, string>, name: string, footer: string): boolean {
  const w = window.open("", "_blank");
  if (!w) return false;
  const purpose = items.purpose?.trim();
  const rest = BLUEPRINT_ITEMS.filter((b) => b.key !== "purpose")
    .map((b) => `<section><h3>${esc(b.title)}</h3><p>${esc(items[b.key]?.trim() || "To be written").replace(/\n/g, "<br>")}</p></section>`)
    .join("");
  w.document.write(`<!doctype html><html><head><title>The Prophetic Blueprint of ${esc(name)}</title><style>
    @page{size:A4;margin:14mm}
    body{font-family:Georgia,'Times New Roman',serif;color:#2b1838;margin:0}
    .frame{border:3px double #4b1d6b;padding:18mm 16mm;min-height:250mm;box-sizing:border-box;position:relative}
    .frame:before{content:"";position:absolute;inset:6px;border:1px solid #6fcf97}
    .top{text-align:center}
    .school{font-size:12px;letter-spacing:.08em;color:#4b1d6b}
    h1{font-size:30px;margin:.4em 0 .1em;font-weight:600}
    .name{font-size:20px;font-style:italic;color:#4b1d6b}
    .purpose{margin:1.4em auto;max-width:150mm;text-align:center;font-size:19px;line-height:1.5;font-style:italic;padding:.8em 1em;border-top:1px solid #c9b8d9;border-bottom:1px solid #c9b8d9}
    .purpose small{display:block;font-style:normal;font-size:11px;color:#3f8f63;margin-bottom:.4em}
    .grid{columns:2;column-gap:10mm}
    section{break-inside:avoid;margin:0 0 5mm}
    h3{font-size:12.5px;color:#3f8f63;margin:0 0 1mm;font-weight:700}
    p{font-size:12.5px;line-height:1.5;margin:0}
    .foot{text-align:center;font-size:11px;color:#6b5a78;margin-top:8mm}
  </style></head><body><div class="frame"><div class="top"><div class="school">School of Purpose</div><h1>The Prophetic Blueprint</h1><div class="name">of ${esc(name)}</div></div>
  <div class="purpose"><small>My purpose</small>${purpose ? esc(purpose).replace(/\n/g, "<br>") : "To be written"}</div>
  <div class="grid">${rest}</div><div class="foot">${esc(footer)}</div></div></body></html>`);
  w.document.close();
  w.focus();
  w.print();
  return true;
}
