import { Flame, HeartHandshake, Megaphone, type LucideIcon } from "lucide-react";

export type Q =
  | { type: "text" | "textarea" | "email" | "tel"; key: string; q: string; hint?: string; optional?: boolean; placeholder?: string }
  | { type: "choice"; key: string; q: string; options: string[]; hint?: string; explain?: string; optional?: boolean }
  | { type: "multi"; key: string; q: string; options: string[]; hint?: string; optional?: boolean }
  | { type: "scale"; key: string; q: string; items: string[]; hint?: string; optional?: boolean }
  | { type: "voice"; key: string; q: string; hint?: string; optional: true }
  | { type: "confirm"; key: string; q: string; items: string[]; hint?: string; optional?: boolean };

export type Role = {
  id: "community" | "media" | "chapel";
  title: string;
  short: string;
  tagline: string;
  icon: LucideIcon;
  hours: string;
  brief: string;
  duties: string[];
  questions: Q[];
};

export const ROLES: Role[] = [
  {
    id: "community",
    title: "Student Success & Community Manager",
    short: "Community",
    tagline: "Be the heartbeat of the campus.",
    icon: HeartHandshake,
    hours: "About 5–7 hours a week, remote",
    brief: "You make sure nobody walks the journey alone.",
    duties: [
      "Welcome every new student and help them settle in",
      "Keep the Tribes and Purpose Square alive with conversation",
      "Notice who has gone quiet and reach out to them",
      "Answer students' messages to hello@",
    ],
    questions: [
      { type: "textarea", key: "Message to a quiet student", q: "A student who was very active suddenly goes silent for two weeks. Write the first message you'd send them.", hint: "Two or three lines is plenty." },
      { type: "choice", key: "Tribe chat clash", q: "Two students clash in a Tribe chat and it's getting heated. What's your first move?", options: ["Message each of them privately", "Post a calm word in the group", "Pause the chat for a while", "Bring in a leader"], explain: "In a line, why that first?" },
      { type: "scale", key: "Self-rating", q: "How would you rate yourself on these?", items: ["Replying to messages quickly", "Remembering names and details", "Staying calm with difficult people"], hint: "1 is not yet, 5 is very strong." },
      { type: "textarea", key: "Community experience", q: "Have you managed or moderated a community before? A WhatsApp group, church unit or club counts.", hint: "Tell us briefly." },
      { type: "textarea", key: "Best welcome", q: "What's the best welcome you've ever received anywhere, and why did it stay with you?" },
    ],
  },
  {
    id: "media",
    title: "Social Media & Marketing Lead",
    short: "Social media",
    tagline: "Tell the School's story to the world.",
    icon: Megaphone,
    hours: "About 5–7 hours a week, remote",
    brief: "You help the right people find their way to purpose.",
    duties: [
      "Turn classes, testimonies and campus moments into posts and reels",
      "Plan and run campaigns across our channels",
      "Grow our audience month by month",
      "Help fill the next cohort",
    ],
    questions: [
      { type: "textarea", key: "Work links", q: "Share links to 1–3 things you've made or grown.", hint: "A page, posts, designs or videos. One link per line.", placeholder: "https://" },
      { type: "multi", key: "Tools", q: "Which tools do you use comfortably?", options: ["Canva", "CapCut", "Photoshop", "Premiere Pro", "Meta Business Suite", "Scheduling tools", "Other"] },
      { type: "multi", key: "Platforms", q: "Which platforms do you understand best?", options: ["Instagram", "TikTok", "YouTube", "X", "LinkedIn", "Facebook", "WhatsApp Channels"] },
      { type: "textarea", key: "Testimony post idea", q: "A student says: “This programme saved my marriage.” Describe the post or reel you'd make from it.", hint: "Two or three lines." },
      { type: "textarea", key: "January cohort caption", q: "Write a caption, under 30 words, inviting people to the January cohort." },
      { type: "textarea", key: "Unforgettable post", q: "What's a post or ad you saw recently that you couldn't stop thinking about? Why?" },
    ],
  },
  {
    id: "chapel",
    title: "Chapel & Devotional Lead",
    short: "Chapel",
    tagline: "Keep the altar of the campus burning.",
    icon: Flame,
    hours: "About 4–6 hours a week, remote",
    brief: "You guard the spiritual life of every space on campus.",
    duties: [
      "Write the purpose notes on Bible verses in the Chapel",
      "Lead prayer and devotionals",
      "Gently guard the spiritual tone of every space",
    ],
    questions: [
      { type: "textarea", key: "Walk with God and ministry", q: "Tell us about your walk with God and any ministry you serve in now.", hint: "Three or four lines." },
      { type: "textarea", key: "Sample purpose note", q: "Pick any verse and write a short purpose note on it, the way you'd explain it to a student.", hint: "Start with the verse reference, then three or four lines." },
      { type: "choice", key: "Bible study rhythm", q: "How often do you study the Bible in depth?", options: ["Daily", "Several times a week", "Weekly", "Occasionally"] },
      { type: "textarea", key: "Leading experience", q: "Have you led prayer meetings, Bible studies or devotionals before? Where?" },
      { type: "textarea", key: "Doctrinally off post", q: "Someone posts a teaching in the Chapel that you believe is doctrinally off. What do you do?", hint: "Two lines." },
      { type: "textarea", key: "Dinner with a Bible character", q: "Which Bible character would you most want to have dinner with, and what would you ask them?" },
    ],
  },
];

export const CONNECTIONS = ["Ex-student", "Current student", "Incoming January student", "Not yet a student"];

export const ABOUT: Q[] = [
  { type: "text", key: "Full name", q: "First, what's your full name?" },
  { type: "tel", key: "WhatsApp", q: "Your WhatsApp number", hint: "Include your country code, e.g. +234.", placeholder: "+234" },
  { type: "email", key: "Email", q: "Your email address", placeholder: "you@example.com" },
  { type: "text", key: "Based in", q: "Where are you based?", placeholder: "City, country" },
  { type: "choice", key: "Connection to the School", q: "What's your connection to the School of Purpose?", options: CONNECTIONS },
  { type: "text", key: "Cohort", q: "Which cohort were you in?", optional: true, placeholder: "e.g. September 2026" },
  { type: "text", key: "Occupation", q: "What do you do for a living?", hint: "One line." },
];

export const SPIRIT: Q[] = [
  { type: "text", key: "Purpose in one sentence", q: "In one sentence, what does purpose mean to you?" },
  { type: "choice", key: "Sounds most like me", q: "Which of these sounds most like you?", options: ["I notice the person standing alone.", "I can't rest until an idea looks beautiful.", "I'd rather pray about it first.", "Give me a problem and a deadline."] },
  { type: "textarea", key: "What the School stirred", q: "What's one thing the School of Purpose changed or stirred in you?", optional: true, hint: "Skip this if you're new." },
  { type: "choice", key: "When life gets busy", q: "You promised 5 hours this week, and life gets busy. What do you do?", options: ["Tell the team early and agree a smaller task", "Push through quietly", "Pause and come back next week", "Hand it to someone else"] },
  { type: "text", key: "Chapter title", q: "If your life were a book, what would this chapter be called?" },
  { type: "text", key: "Hidden skill", q: "What's a skill you have that most people don't know about?" },
  { type: "voice", key: "Voice note", q: "Want to tell us in your own voice why you'd like to serve?", hint: "Optional. Up to 60 seconds. It can be easier than typing.", optional: true },
];

export const COMMIT: Q[] = [
  { type: "choice", key: "Hours per week", q: "How many hours can you give each week?", options: ["1–3", "4–6", "7–10", "10+"] },
  { type: "multi", key: "Best times", q: "When are you usually free?", options: ["Weekday mornings", "Weekday afternoons", "Weekday evenings", "Saturdays", "Sundays"] },
  { type: "text", key: "Earliest start", q: "When could you start?", placeholder: "e.g. 5 January" },
  { type: "confirm", key: "Commitments", q: "A few things to agree to", items: [
    "I understand this is a volunteer, unpaid role.",
    "I can commit for at least one full cohort (about 3 months).",
    "I will treat student information as confidential.",
    "I'm willing to join a short onboarding call.",
  ] },
  { type: "textarea", key: "Anything else", q: "Anything else you'd like us to know?", optional: true },
];

export const NON_STUDENT_PLEDGE = "I'm not yet a student, and I commit to enrolling in and attending the School of Purpose (January cohort or the next one).";
