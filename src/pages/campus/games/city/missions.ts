// Turns a player's Prophetic Blueprint into Purpose City missions.
import { DEFAULT_TRIBES, matchTribe } from "@/convex/lib/tribes.ts";
import { HALF, ROAD, TOWER, type Landmark, type Point } from "./city-map.ts";

// radius: how close counts as arriving (landmarks sit on a plinth, so their circle is wider).
export type Mission = { id: string; title: string; detail: string; target: Point; targetName: string; color: string; radius: number };

const short = (text: string, max = 90) => {
  const t = text.replace(/\s+/g, " ").trim();
  return t.length > max ? `${t.slice(0, max - 1).trimEnd()}…` : t;
};

// Splits an assignments answer into separate tasks ("1. Teach youth; 2. Write books" -> two tasks).
export function splitAssignments(text: string | undefined): string[] {
  if (!text) return [];
  return text
    .split(/\n|;|•|•|\s\d+[.)]\s|^\d+[.)]\s|,(?=\s*[A-Z])/)
    .map((s) => s.replace(/^\s*[-*\d.)]+\s*/, "").trim())
    .filter((s) => s.length > 2)
    .slice(0, 3);
}

// The area of purpose a piece of text points to most, or null.
export function sphereFor(items: Record<string, string>): string | null {
  let best: { sphere: string; score: number } | null = null;
  for (const t of DEFAULT_TRIBES) {
    const { score } = matchTribe(items, t.keywords);
    if (score > 0 && (!best || score > best.score)) best = { sphere: t.sphere, score };
  }
  return best?.sphere ?? null;
}

const HELPER_SPOT: Point = { x: -HALF + ROAD / 2 + 4, z: HALF - ROAD / 2 - 4 };

export type MissionPlan = { missions: Mission[]; purpose: string; personal: boolean };

export function planMissions(items: Record<string, string> | null, landmarks: Landmark[]): MissionPlan {
  const it = items ?? {};
  const bySphere = (s: string | null) => landmarks.find((l) => l.sphere === s);
  const calling = bySphere(sphereFor({ calling: it.calling ?? "", purpose: it.purpose ?? "" })) ?? bySphere("Education")!;
  const audience = bySphere(sphereFor({ audience: it.audience ?? "" })) ?? bySphere("Social impact")!;
  const personal = !!(it.purpose || it.calling || it.assignments);

  const tasks = splitAssignments(it.assignments);
  const assignmentList = tasks.length > 0 ? tasks : ["Serve one person with your gift", "Share what you have learned", "Practise your calling"];
  // Spread the assignments over the calling district, the audience district and one more.
  const others = landmarks.filter((l) => l.id !== calling.id && l.id !== audience.id);
  const stops = [calling, audience, others[(assignmentList.length * 3) % others.length]];

  const missions: Mission[] = [
    {
      id: "calling",
      title: `Go to your calling: ${calling.name}`,
      detail: it.calling ? `Your calling: "${short(it.calling)}"` : "Every purpose starts with a calling. Drive to the district that fits yours.",
      target: calling,
      targetName: calling.name,
      color: calling.color,
      radius: 17,
    },
    ...assignmentList.map((task, i) => {
      const stop = stops[i % stops.length];
      return {
        id: `assignment${i}`,
        title: `Assignment ${i + 1}: deliver to ${stop.name}`,
        detail: `"${short(task)}"`,
        target: stop,
        targetName: stop.name,
        color: stop.color,
        radius: 17,
      };
    }),
    {
      id: "helper",
      title: "Meet your destiny helper",
      detail: it.helper ? `"${short(it.helper)}". Find them at Helpers' Corner.` : "God sends helpers. Meet yours at Helpers' Corner.",
      target: HELPER_SPOT,
      targetName: "Helpers' Corner",
      color: "#14b8a6",
      radius: 8,
    },
    {
      id: "audience",
      title: `Serve your people at ${audience.name}`,
      detail: it.audience ? `You are called to: "${short(it.audience)}"` : "Purpose is always for people. Go and serve them.",
      target: audience,
      targetName: audience.name,
      color: audience.color,
      radius: 17,
    },
    {
      id: "tower",
      title: "Reach Purpose Tower",
      detail: "You have walked in your assignments. Now stand in your purpose.",
      target: { x: TOWER.x, z: TOWER.z },
      targetName: "Purpose Tower",
      color: "#facc15",
      radius: 17,
    },
  ];
  return { missions, purpose: it.purpose ? short(it.purpose, 220) : "", personal };
}

// Short warnings shown when a player drives into a red zone: their own destiny warnings when written.
export function warningsFrom(items: Record<string, string> | null): string[] {
  const own = (items?.warning ?? "")
    .split(/\n|;|,|•/)
    .map((s) => s.trim())
    .filter((s) => s.length > 2 && s.length < 60);
  return own.length > 0 ? own : ["Distraction", "Procrastination", "Pride", "Fear", "Comparison", "Bitterness"];
}
