import { cn } from "@/lib/utils.ts";
import { initials } from "./tribe-style.ts";

// Same colours as the tribes, so the Square feels like one place.
const COLORS = ["#7c3aed", "#db2777", "#2563eb", "#d97706", "#dc2626", "#0891b2", "#c026d3", "#16a34a", "#4f46e5", "#ea580c"];

export function personColor(name: string): string {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return COLORS[h % COLORS.length];
}

export function Avatar({ name, size = "md", className }: { name: string; size?: "sm" | "md" | "lg"; className?: string }) {
  const dim = size === "sm" ? "size-7 text-[11px]" : size === "lg" ? "size-12 text-base" : "size-10 text-sm";
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white ring-2 ring-background", dim, className)}
      style={{ background: `linear-gradient(145deg, ${personColor(name)}, color-mix(in oklab, ${personColor(name)} 65%, black))` }}
    >
      {initials(name)}
    </span>
  );
}

export function timeAgo(ms: number, now = Date.now()): string {
  const s = Math.max(0, Math.round((now - ms) / 1000));
  if (s < 60) return "just now";
  const m = Math.round(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.round(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(ms).toLocaleDateString([], { day: "numeric", month: "short" });
}

// Post starters. A post made from one begins with its prefix, which the feed shows as a coloured tag.
export const STARTERS = [
  { prefix: "Win: ", tag: "Win", label: "Share a win", color: "#16a34a", placeholder: "What has God done, or what did you achieve this week?" },
  { prefix: "Prayer request: ", tag: "Prayer request", label: "Ask for prayer", color: "#7c3aed", placeholder: "What would you like the community to pray with you about?" },
  { prefix: "Encouragement: ", tag: "Encouragement", label: "Encourage someone", color: "#d97706", placeholder: "A word, a scripture or a lesson that could lift someone today" },
  { prefix: "Question: ", tag: "Question", label: "Ask a question", color: "#2563eb", placeholder: "What are you trying to figure out about your purpose?" },
] as const;

export function splitStarter(body: string) {
  const s = STARTERS.find((x) => body.startsWith(x.prefix));
  return s ? { tag: s.tag as string, color: s.color as string, text: body.slice(s.prefix.length) } : { tag: null, color: "", text: body };
}
