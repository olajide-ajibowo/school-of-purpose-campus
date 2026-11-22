// Keep in step with SECTIONS in convex/bowo/profile.ts.
export const SECTIONS = [
  { id: "interests", label: "Interests and curiosities" },
  { id: "strengths", label: "Strengths and developing abilities" },
  { id: "values", label: "Values and convictions" },
  { id: "experiences", label: "Experiences and lessons" },
  { id: "needs", label: "Problems and needs that interest me" },
  { id: "skills", label: "Skills I want to develop" },
  { id: "patterns", label: "Patterns I am noticing" },
  { id: "possibilities", label: "Possibilities to explore" },
  { id: "experiments", label: "Experiments and next steps" },
  { id: "bible", label: "Bible passages and lessons studied" },
  { id: "lecturer", label: "Questions for a lecturer" },
] as const;

export type SectionId = (typeof SECTIONS)[number]["id"];

export const sectionLabel = (id: string) => SECTIONS.find((s) => s.id === id)?.label ?? id;
