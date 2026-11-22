// Sends text in parts so each save stays small.
export function partsOf(text: string, size = 60_000): string[] {
  const parts: string[] = [];
  let rest = text;
  while (rest.length > 0) {
    let cut = Math.min(size, rest.length);
    if (cut < rest.length) {
      const para = rest.lastIndexOf("\n\n", cut);
      if (para > size / 2) cut = para;
    }
    parts.push(rest.slice(0, cut));
    rest = rest.slice(cut);
  }
  return parts;
}
