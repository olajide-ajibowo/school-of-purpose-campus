// Content for the interactive story. Teachings are only the ones in "Prophetic Blueprint"
// by Olajide Ajibowo; lines in quotes are from the book. Never add teachings that are not in it.

export type PathId = "up" | "within" | "around";

export type StoryPath = {
  id: PathId;
  title: string;
  hint: string;
  teaching: string;
  book: string;
  // Which of the person's own answers to echo back on this path
  echoIds: string[];
  echoLead: string;
};

export const PATHS: StoryPath[] = [
  {
    id: "up",
    title: "Look Up",
    hint: "Draw closer to the One who made you",
    teaching: "Looking up \"entails spending time with God, studying His word, praying, and following the leading of Christ.\" The book adds: \"God wants you more than He wants to use you.\"",
    book: "Chapter 14, Look Up",
    echoIds: ["look-up"],
    echoLead: "You said about drawing closer to God:",
  },
  {
    id: "within",
    title: "Look Within",
    hint: "Notice what has been in you all along",
    teaching: "God \"will shed light on you and show you what is within you.\" The book says \"the repetitive pain you go through is a signal to your purpose\", and to document your encounters.",
    book: "Chapter 14, Look Within",
    echoIds: ["repeated-pain", "talent", "encounter"],
    echoLead: "From your own answers:",
  },
  {
    id: "around",
    title: "Look Around You",
    hint: "See who and what you are sent toward",
    teaching: "\"Every purpose is targeted at someone, people, or places.\" The book points to Bezalel in Exodus 31 and says finding your target audience is \"a journey in the spirit\".",
    book: "Chapter 14, Look Around You",
    echoIds: ["around", "problem"],
    echoLead: "You mentioned:",
  },
];

export type Obstacle = {
  id: string;
  title: string;
  scene: string;
  choices: { text: string; aligned: boolean; feedback: string }[];
  book: string;
};

export const OBSTACLES: Obstacle[] = [
  {
    id: "assignment",
    title: "The closed door",
    scene: "A project you poured yourself into comes to an end. A voice says: \"Maybe that was all you were meant to do.\"",
    choices: [
      { text: "Then my purpose is over", aligned: false, feedback: "The book warns that confusing an assignment for the purpose \"will limit\" your destiny and \"result in fulfilling an incomplete destiny\"." },
      { text: "That was an assignment. My purpose remains, so I ask what comes next", aligned: true, feedback: "Assignments \"are usually time-bound. Some assignments are for a season, others for a lifetime.\" Purpose is lasting." },
      { text: "I must have misheard from the start", aligned: false, feedback: "The book does not say an ended assignment means you misheard. It separates the lasting purpose from time-bound assignments." },
    ],
    book: "Chapter 1 and Chapter 3",
  },
  {
    id: "comparison",
    title: "The crowded road",
    scene: "Others your age seem to be far ahead. You feel the pull to match their pace.",
    choices: [
      { text: "Copy their timeline", aligned: false, feedback: "Galatians 6:4-5 in the book: \"you won't need to compare yourself to anyone else.\" Comparison comes when you do not wait on God." },
      { text: "Ask the Holy Spirit for my own timeline and write specific dates", aligned: true, feedback: "The book: timelines are set \"by the leading of the Holy Spirit and not just by your own volition\" and should be \"very specific and clear\"." },
      { text: "Stop setting any dates so I never feel behind", aligned: false, feedback: "The book says timelines must be specific and clear. They show \"when you haven't done something\" so you can evaluate." },
    ],
    book: "Chapter 8, Timelines",
  },
  {
    id: "gift",
    title: "The tempting offer",
    scene: "Someone offers you money for something you do through a spiritual gift.",
    choices: [
      { text: "Accept. A gift can be priced like any skill", aligned: false, feedback: "The book: spiritual gifts \"should not be used for financial gain. They should only be used in accordance with the direction of the Holy Spirit.\"" },
      { text: "Use it as the Spirit directs. Where I have a talent, that can fund the work", aligned: true, feedback: "\"Spiritual gift is a resource, God is the source.\" In the book it is talent, not spiritual gift, that can sponsor purpose." },
      { text: "Never use the gift again, to be safe", aligned: false, feedback: "The book does not ask you to hide it. It asks you to use it as the Holy Spirit directs." },
    ],
    book: "Chapter 5, Spiritual Gifts; Chapter 4, Talent",
  },
];

export type DotItem = { qid: string; item: string; book: string; why: string };

// Each of the person's answers maps to the blueprint item its question was drawn from.
export const DOT_ITEMS: DotItem[] = [
  { qid: "problem", item: "Purpose", book: "Chapter 1", why: "Purpose is a solution to a problem." },
  { qid: "talent", item: "Talent", book: "Chapter 4", why: "Talent is traced, trained and traded." },
  { qid: "gift", item: "Spiritual Gift", book: "Chapter 5", why: "Rom 12 and 1 Cor 12: a resource, with God as the source." },
  { qid: "encounter", item: "Encounter", book: "Chapter 7", why: "Visions, dreams and prophecies, documented and vetted." },
  { qid: "season", item: "Timelines", book: "Chapter 8", why: "A purpose impact metre, set by the Holy Spirit." },
  { qid: "tribe", item: "Tribe", book: "Chapter 9", why: "Mirror your life with Bible characters and mentors." },
  { qid: "name", item: "Name Code", book: "Chapter 11", why: "The meaning of your name." },
  { qid: "around", item: "Target Audience", book: "Chapter 12", why: "Found in the Spirit, and a niche." },
  { qid: "helpers", item: "Destiny Helpers", book: "Chapter 13", why: "Focus on the Sender." },
  { qid: "small-step", item: "Assignment", book: "Chapter 3", why: "A task, often time-bound." },
];

export type Future = { text: string; aligned: boolean; outcome: string };

export const FUTURES: Future[] = [
  { text: "I begin small where I am, with a date", aligned: true, outcome: "The book: \"Start small, very small if you can, and then see how big you will become.\" And: \"conquer your locality before you conquer the world.\"" },
  { text: "I wait until the platform is big enough", aligned: false, outcome: "The book warns that the stage you crave \"will eat you up quickly\" without humility. Seeds drive roots, not fruits." },
  { text: "I skip straight to the largest version", aligned: false, outcome: "\"I am not saying don't be big, but start small.\" The book asks you to begin in your locality first." },
];
