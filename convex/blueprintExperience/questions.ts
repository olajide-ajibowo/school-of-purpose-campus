// Questions for the Prophetic Blueprint Experience. Each one is drawn from a chapter of the
// book "Prophetic Blueprint" by Olajide Ajibowo. Shared by the frontend and the backend.
// This file must not import anything so both sides can use it.

export type ExperienceQuestion = {
  id: string;
  // What the guide says, in a warm conversational voice
  prompt: string;
  // Chapter the question comes from
  book: string;
  // Tap-to-answer options. The person can always write their own answer instead.
  options?: string[];
  placeholder: string;
  // Used by the avatar brief, as a short label for the answer
  label: string;
  optional: boolean;
};

export const MAX_ANSWER_LENGTH = 600;
export const MIN_ANSWERS_FOR_AVATAR = 4;

export const EXPERIENCE_QUESTIONS: ExperienceQuestion[] = [
  {
    id: "look-up",
    prompt: "Let us begin where the book begins, with God. What does drawing closer to Him look like in your life at the moment?",
    book: "Chapter 14, Look Up",
    placeholder: "Write in your own words, for example how you pray, read or spend time with God.",
    label: "Drawing closer to God",
    optional: false,
  },
  {
    id: "problem",
    prompt: "The book says purpose is a solution to a problem. What problem around you do you keep noticing and caring about?",
    book: "Chapter 1, Purpose",
    placeholder: "A need in people, a community, a system, anything you cannot stop thinking about.",
    label: "A problem I care about",
    optional: false,
  },
  {
    id: "repeated-pain",
    prompt: "Look within. Has a particular hardship repeated in your life, and have you found yourself helping others through it?",
    book: "Chapter 14, Look Within",
    placeholder: "Share only what you are comfortable with. You can skip this one.",
    label: "A repeated hardship",
    optional: true,
  },
  {
    id: "talent",
    prompt: "Talent is something to trace, train and trade. What do people often notice you being good at, even without training?",
    book: "Chapter 4, Talent",
    placeholder: "Something that comes naturally to you.",
    label: "A natural talent",
    optional: false,
  },
  {
    id: "gift",
    prompt: "Which of these is closest to how you naturally serve others? Choose one, or describe it yourself.",
    book: "Chapter 5, Spiritual Gifts (Romans 12)",
    options: ["Serving practically", "Teaching and explaining", "Encouraging others", "Giving generously", "Leading and organising", "Showing mercy and care"],
    placeholder: "Or write how you serve in your own words.",
    label: "How I naturally serve",
    optional: true,
  },
  {
    id: "encounter",
    prompt: "The book encourages documenting your encounters. Is there a dream, word, vision or strong sense you would like to record here?",
    book: "Chapter 7, Encounter",
    placeholder: "Describe it briefly. Remember to have it vetted by people you trust.",
    label: "An encounter I have documented",
    optional: true,
  },
  {
    id: "around",
    prompt: "Look around you. Who or which place keeps coming to your mind when you think about serving?",
    book: "Chapter 12, Target Audience; Chapter 14, Look Around You",
    placeholder: "A group of people, a kind of place, a community.",
    label: "People or place on my heart",
    optional: false,
  },
  {
    id: "tribe",
    prompt: "Is there a person in the Bible, or someone ahead of you in life, whose story mirrors part of yours?",
    book: "Chapter 9, Biblical Tribe and Contemporary Tribe",
    placeholder: "Name them and say what feels similar.",
    label: "A story that mirrors mine",
    optional: true,
  },
  {
    id: "name",
    prompt: "Do you know what your name means, or why it was given to you?",
    book: "Chapter 11, Name Code",
    placeholder: "Write what you know. It is fine if you do not know yet.",
    label: "My name and its meaning",
    optional: true,
  },
  {
    id: "helpers",
    prompt: "Who has God used to help you or open a door for you along the way?",
    book: "Chapter 13, Destiny Helpers",
    placeholder: "People, moments or kinds of help. Remember the book says to focus on the Sender.",
    label: "Those who have helped me",
    optional: true,
  },
  {
    id: "season",
    prompt: "Where do you feel you are on the journey right now?",
    book: "Chapter 8, Timelines; Chapter 3, Assignment",
    options: [
      "Just beginning to ask the questions",
      "Noticing patterns in my life",
      "Clear on a direction and ready to start",
      "Already walking an assignment and refining it",
    ],
    placeholder: "Or describe your season in your own words.",
    label: "Where I am on the journey",
    optional: false,
  },
  {
    id: "small-step",
    prompt: "The book speaks of the charm in smallness: begin in your locality. What is one small thing you could start where you are?",
    book: "The Charm in Smallness",
    placeholder: "One small, specific step.",
    label: "A small step I could start",
    optional: false,
  },
  {
    id: "setting",
    prompt: "Last one, and it shapes your visual. Which setting feels most like the place your journey is happening?",
    book: "For your avatar only",
    options: ["Hills at first light", "A city rooftop at dusk", "A quiet garden", "A shoreline at sunrise", "A candle-lit library", "An open road"],
    placeholder: "Or describe a place that feels like yours.",
    label: "A setting that feels like my journey",
    optional: false,
  },
];

export const QUESTION_IDS = new Set(EXPERIENCE_QUESTIONS.map((q) => q.id));
