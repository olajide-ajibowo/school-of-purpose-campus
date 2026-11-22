// Bible references named by the School of Purpose brief. Only the reference and a neutral theme are shown;
// the wording of the verses is not reproduced here, so nothing can be misquoted.
export type Passage = { ref: string; theme: string };

export const PASSAGES: Passage[] = [
  { ref: "Ephesians 2:10", theme: "Being created in Christ Jesus for good works." },
  { ref: "1 Corinthians 1:9", theme: "Being called into fellowship with Christ." },
  { ref: "Romans 12:2", theme: "Transformation through the renewing of the mind." },
  { ref: "Matthew 6:33", theme: "Seeking God's kingdom and righteousness." },
  { ref: "Jeremiah 1:4-10", theme: "A biblical account of calling." },
  { ref: "Exodus 3-4", theme: "Moses and his response to God's call." },
  { ref: "Ephesians 4:11-16", theme: "Gifts, service and the building up of the body of Christ." },
];

export type Theme = { stage: string; label: string; courseWords: string[]; passages: string[] };

// Which course titles and passages sit near each journey theme.
export const THEMES: Theme[] = [
  { stage: "up", label: "Look Up", courseWords: ["look up", "purpose foundations", "studying the bible"], passages: ["1 Corinthians 1:9", "Matthew 6:33", "Exodus 3-4", "Jeremiah 1:4-10"] },
  { stage: "within", label: "Look Within", courseWords: ["look within", "talents", "destiny warnings", "routines", "re-engineering"], passages: ["Ephesians 2:10", "Romans 12:2"] },
  { stage: "around", label: "Look Around", courseWords: ["look around", "capstone"], passages: ["Ephesians 4:11-16", "Matthew 6:33"] },
];

// The four books named by the School. They are matched to Library entries by title.
export const BOOK_WORDS = ["everybody is born pregnant", "formed in brokenness", "re-engineering routines", "routine engineering", "prophetic blueprint"];
