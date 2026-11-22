export type Verse = { ref: string; before: string; answer: string; after: string };

// Short quotations from the NIV. The player types the missing word.
export const VERSES: Verse[] = [
  { ref: "John 3:16", before: "For God so", answer: "loved", after: "the world that he gave his one and only Son" },
  { ref: "Psalm 23:1", before: "The Lord is my", answer: "shepherd", after: ", I lack nothing." },
  { ref: "Proverbs 3:5", before: "Trust in the Lord with all your", answer: "heart", after: "and lean not on your own understanding." },
  { ref: "Philippians 4:13", before: "I can do all this through him who gives me", answer: "strength", after: "." },
  { ref: "Jeremiah 29:11", before: "For I know the", answer: "plans", after: "I have for you, declares the Lord." },
  { ref: "Psalm 119:105", before: "Your word is a", answer: "lamp", after: "for my feet, a light on my path." },
  { ref: "Matthew 6:33", before: "But seek first his", answer: "kingdom", after: "and his righteousness." },
  { ref: "Romans 8:28", before: "And we know that in all things God works for the", answer: "good", after: "of those who love him." },
  { ref: "Isaiah 40:31", before: "They will soar on wings like", answer: "eagles", after: "." },
  { ref: "Joshua 1:9", before: "Be strong and", answer: "courageous", after: ". Do not be afraid." },
];
