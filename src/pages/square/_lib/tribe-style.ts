import {
  Briefcase, Church, Cpu, GraduationCap, HandHeart, HeartHandshake, HeartPulse, Landmark, Mic, Palette, Users,
  type LucideIcon,
} from "lucide-react";

// Each area of purpose has its own colour and emblem, the way each tribe camped under its own standard.
// Colours match the districts in Purpose City.
const STYLES: Record<string, { color: string; icon: LucideIcon }> = {
  "Faith and ministry": { color: "#7c3aed", icon: Church },
  "Family and marriage": { color: "#db2777", icon: HeartHandshake },
  "Education": { color: "#2563eb", icon: GraduationCap },
  "Business and enterprise": { color: "#d97706", icon: Briefcase },
  "Government and leadership": { color: "#dc2626", icon: Landmark },
  "Media and communication": { color: "#0891b2", icon: Mic },
  "Arts and entertainment": { color: "#c026d3", icon: Palette },
  "Health and wellbeing": { color: "#16a34a", icon: HeartPulse },
  "Science and technology": { color: "#4f46e5", icon: Cpu },
  "Social impact": { color: "#ea580c", icon: HandHeart },
};

const FALLBACK = ["#0f766e", "#9333ea", "#b45309", "#be123c", "#1d4ed8"];

export function tribeStyle(sphere: string): { color: string; icon: LucideIcon } {
  const s = STYLES[sphere];
  if (s) return s;
  let h = 0;
  for (const ch of sphere) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return { color: FALLBACK[h % FALLBACK.length], icon: Users };
}

// A swallow-tailed banner.
export const PENNANT = "polygon(0 0, 100% 0, 100% 100%, 50% 80%, 0 100%)";

export const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
