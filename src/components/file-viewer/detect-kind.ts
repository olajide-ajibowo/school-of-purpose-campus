import type { ViewerKind } from "./context.ts";

const BY_EXT: Array<[RegExp, ViewerKind]> = [
  [/\.pdf$/i, "pdf"],
  [/\.(png|jpe?g|gif|webp|avif|svg)$/i, "image"],
  [/\.(mp4|webm|mov|m4v)$/i, "video"],
  [/\.(mp3|m4a|wav|ogg|aac)$/i, "audio"],
  [/\.(txt|md|csv)$/i, "text"],
];

function fromName(name: string): ViewerKind | null {
  const clean = name.split(/[?#]/)[0] ?? name;
  return BY_EXT.find(([re]) => re.test(clean))?.[1] ?? null;
}

function fromMime(type: string): ViewerKind {
  if (type.includes("pdf")) return "pdf";
  if (type.startsWith("image/")) return "image";
  if (type.startsWith("video/")) return "video";
  if (type.startsWith("audio/")) return "audio";
  if (type.startsWith("text/plain") || type.includes("csv") || type.includes("markdown")) return "text";
  if (type.startsWith("text/html")) return "web";
  return "other";
}

// Uploaded files have no extension in their link, so ask the server what the file is.
export async function detectKind(url: string, names: string[], signal: AbortSignal): Promise<ViewerKind> {
  for (const n of [...names, url]) {
    const guess = fromName(n);
    if (guess) return guess;
  }
  for (const method of ["HEAD", "GET"] as const) {
    try {
      // For GET, stop as soon as the headers arrive so the file is not downloaded twice.
      const ctrl = new AbortController();
      signal.addEventListener("abort", () => ctrl.abort());
      const res = await fetch(url, { method, signal: ctrl.signal });
      const type = res.headers.get("content-type");
      ctrl.abort();
      if (res.ok && type) return fromMime(type);
    } catch {
      if (signal.aborted) return "other";
    }
  }
  // Other websites usually refuse this check; show them as a web page.
  return "web";
}
