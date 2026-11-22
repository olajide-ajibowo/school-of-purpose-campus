// Starting tribes and the blueprint matching rule. Shared by the backend and the pages.

export const SPHERES = [
  "Faith and ministry",
  "Family and marriage",
  "Education",
  "Business and enterprise",
  "Government and leadership",
  "Media and communication",
  "Arts and entertainment",
  "Health and wellbeing",
  "Science and technology",
  "Social impact",
] as const;

export type TribeSeed = { name: string; sphere: string; description: string; keywords: string[] };

export const DEFAULT_TRIBES: TribeSeed[] = [
  { name: "Ministers and Intercessors", sphere: "Faith and ministry", description: "Called to preach, pastor, pray and build the church.", keywords: ["preach", "pastor", "minister", "ministry", "church", "pray", "prayer", "intercession", "intercessor", "evangel", "apostle", "prophet", "worship", "gospel", "missions", "missionary"] },
  { name: "Family and Marriage Builders", sphere: "Family and marriage", description: "Restoring homes, raising children and strengthening marriages.", keywords: ["marriage", "family", "families", "home", "couple", "parent", "children", "child", "wife", "husband", "singles", "relationship"] },
  { name: "Teachers and Educators", sphere: "Education", description: "Raising minds through teaching, training and mentoring.", keywords: ["teach", "teacher", "educat", "school", "train", "mentor", "lecture", "tutor", "learning", "curriculum", "coach", "students"] },
  { name: "Kingdom Entrepreneurs", sphere: "Business and enterprise", description: "Building businesses, creating jobs and funding vision.", keywords: ["business", "entrepreneur", "company", "enterprise", "startup", "wealth", "finance", "money", "invest", "trade", "commerce", "market", "sales", "employ", "jobs"] },
  { name: "Leaders and Nation Builders", sphere: "Government and leadership", description: "Called to govern, lead, reform and serve nations.", keywords: ["lead", "leader", "govern", "politic", "nation", "policy", "law", "legal", "justice", "public service", "reform", "administration", "community leader"] },
  { name: "Voices and Storytellers", sphere: "Media and communication", description: "Writers, speakers, broadcasters and content creators.", keywords: ["write", "writer", "author", "book", "media", "speak", "speaker", "broadcast", "podcast", "journalis", "content", "communicat", "blog", "radio", "television", "social media"] },
  { name: "Creatives and Worship Artists", sphere: "Arts and entertainment", description: "Music, film, design, fashion and the arts.", keywords: ["music", "sing", "song", "artist", "art", "film", "movie", "design", "fashion", "drama", "creative", "dance", "photograph", "paint"] },
  { name: "Healers and Carers", sphere: "Health and wellbeing", description: "Medicine, counselling, mental health and care for the hurting.", keywords: ["health", "heal", "doctor", "nurse", "medic", "counsel", "therapy", "therapist", "mental", "care", "wellbeing", "wellness", "fitness", "hospital"] },
  { name: "Tech and Innovators", sphere: "Science and technology", description: "Solving problems with technology, science and invention.", keywords: ["tech", "technology", "software", "code", "engineer", "innovat", "science", "research", "data", "digital", "app", "invent", "ai "] },
  { name: "Justice and Social Impact", sphere: "Social impact", description: "Serving the poor, the youth and the forgotten; driving change.", keywords: ["poor", "poverty", "charity", "ngo", "foundation", "orphan", "widow", "youth", "young people", "rural", "outreach", "humanitarian", "advocacy", "change", "impact", "community"] },
];

// The blueprint answers that say who a person is called to be and serve.
export const MATCH_ITEMS = ["purpose", "calling", "assignments", "audience", "tribe", "talent", "gift"] as const;

export type TribeMatch = { score: number; words: string[] };

// Counts how many of a tribe's keywords appear in the person's blueprint answers.
export function matchTribe(items: Record<string, string>, keywords: string[]): TribeMatch {
  const text = " " + MATCH_ITEMS.map((k) => items[k] ?? "").join(" ").toLowerCase().replace(/\s+/g, " ") + " ";
  const words = keywords.filter((k) => k.trim() && text.includes(k.toLowerCase()));
  return { score: words.length, words: words.map((w) => w.trim()) };
}
