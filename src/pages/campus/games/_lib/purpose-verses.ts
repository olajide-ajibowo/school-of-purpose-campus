export type PurposeVerse = { ref: string; text: string };

// Short NIV quotations about purpose, calling and service. Reference is always shown with the text.
export const PURPOSE_VERSES: PurposeVerse[] = [
  { ref: "Ephesians 2:10", text: "For we are God's handiwork, created in Christ Jesus to do good works, which God prepared in advance for us to do." },
  { ref: "Jeremiah 29:11", text: "\"For I know the plans I have for you,\" declares the Lord, \"plans to prosper you and not to harm you, plans to give you hope and a future.\"" },
  { ref: "Proverbs 19:21", text: "Many are the plans in a person's heart, but it is the Lord's purpose that prevails." },
  { ref: "Romans 8:28", text: "And we know that in all things God works for the good of those who love him, who have been called according to his purpose." },
  { ref: "Matthew 5:16", text: "Let your light shine before others, that they may see your good deeds and glorify your Father in heaven." },
  { ref: "1 Corinthians 12:7", text: "Now to each one the manifestation of the Spirit is given for the common good." },
  { ref: "Colossians 3:23", text: "Whatever you do, work at it with all your heart, as working for the Lord." },
  { ref: "2 Timothy 1:9", text: "He has saved us and called us to a holy life, not because of anything we have done but because of his own purpose and grace." },
  { ref: "Psalm 139:14", text: "I praise you because I am fearfully and wonderfully made." },
  { ref: "Ephesians 4:12", text: "To equip his people for works of service, so that the body of Christ may be built up." },
];

// Picks a verse different from the previous one so consecutive moves do not repeat.
export function nextVerse(lastRef: string | null): PurposeVerse {
  const pool = PURPOSE_VERSES.filter((v) => v.ref !== lastRef);
  return pool[Math.floor(Math.random() * pool.length)];
}
