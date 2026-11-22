// Outside meeting links (Google Meet, Zoom, YouTube Live, Jitsi) used instead of the in-app classroom.
// Shared by the backend (validation) and the frontend (labels).

export type Venue = "classroom" | "link";

const PROVIDERS: { match: RegExp; label: string }[] = [
  { match: /(^|\.)meet\.google\.com$/, label: "Google Meet" },
  { match: /(^|\.)zoom\.(us|com)$/, label: "Zoom" },
  { match: /(^|\.)(youtube\.com|youtu\.be)$/, label: "YouTube Live" },
  { match: /(^|\.)(meet\.jit\.si|jitsi\.[a-z.]+)$/, label: "Jitsi Meet" },
  { match: /(^|\.)teams\.(microsoft|live)\.com$/, label: "Microsoft Teams" },
];

// Returns a clean https link, or null when the text is not a usable web link.
export function normaliseMeetingLink(raw: string): string | null {
  const text = raw.trim();
  if (!text) return null;
  const withScheme = /^[a-z]+:\/\//i.test(text) ? text : `https://${text}`;
  let url: URL;
  try {
    url = new URL(withScheme);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || !url.hostname.includes(".")) return null;
  return url.toString();
}

// A friendly name for the service behind a link, e.g. "Google Meet".
export function meetingProvider(link: string): string {
  try {
    const host = new URL(link).hostname.toLowerCase();
    return PROVIDERS.find((p) => p.match.test(host))?.label ?? "the meeting link";
  } catch {
    return "the meeting link";
  }
}
