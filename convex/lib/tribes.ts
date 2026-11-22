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

// The Monday that starts the current week, in Lagos time (UTC+1), as YYYY-MM-DD.
export function weekStartOf(ms: number): string {
  const d = new Date(ms + 60 * 60 * 1000);
  const day = (d.getUTCDay() + 6) % 7; // Monday = 0
  d.setUTCDate(d.getUTCDate() - day);
  return d.toISOString().slice(0, 10);
}

export const CIRCLE_SIZE = 5;

type Challenge = { title: string; detail: string };

// A rotating challenge per area of purpose, used when no elder or admin has set one for the week.
const CHALLENGES: Record<string, Challenge[]> = {
  "Faith and ministry": [
    { title: "Pray for three people by name", detail: "Pick three people in your world, pray for them every day this week, and tell one of them." },
    { title: "Share one scripture that carried you", detail: "Post the verse and the moment it met you. Someone in the tribe needs it." },
    { title: "Serve without being seen", detail: "Do one act of service in your church or community this week that no one will thank you for." },
    { title: "Disciple one person", detail: "Spend 30 minutes with someone younger in faith. Ask what they are struggling with and pray together." },
  ],
  "Family and marriage": [
    { title: "One intentional family moment", detail: "Plan one evening with no phones: a meal, a walk or a story. Share what you learned." },
    { title: "Encourage a couple or a parent", detail: "Send a real message of encouragement to a couple or a parent who is carrying a lot." },
    { title: "Write a family vision line", detail: "Write one sentence about what your home stands for. Share it with your tribe." },
    { title: "Restore one relationship", detail: "Reach out to one family member you have drifted from." },
  ],
  "Education": [
    { title: "Mentor one young person", detail: "Give 30 minutes to a student or young person. Ask about their dreams and share one lesson." },
    { title: "Teach something in five minutes", detail: "Record or write a five-minute lesson on something you know well and post it." },
    { title: "Learn one new thing in your field", detail: "Read an article, watch a talk or take a short lesson. Share your biggest takeaway." },
    { title: "Answer someone's question", detail: "Find a question in the Square or your tribe and give a thoughtful answer." },
  ],
  "Business and enterprise": [
    { title: "Name one problem you can solve", detail: "Write down one real problem people pay to have solved, and how your gift fits it." },
    { title: "Talk to three potential customers", detail: "Ask three people about their need before you build anything. Share what surprised you." },
    { title: "Fix one thing in your money", detail: "Track every expense for seven days, or set up one savings habit. Share what you changed." },
    { title: "Help another builder", detail: "Introduce someone in the tribe to a contact, a tool or an idea that can move them forward." },
  ],
  "Government and leadership": [
    { title: "Lead one small thing well", detail: "Take responsibility for one task in your church, work or street this week, and finish it well." },
    { title: "Learn how a decision is made", detail: "Find out how one local decision that affects you is made, and who makes it." },
    { title: "Write your leadership value", detail: "In one sentence, what kind of leader will you be? Share it." },
    { title: "Serve someone under your care", detail: "Ask one person you lead or influence what would help them, then do it." },
  ],
  "Media and communication": [
    { title: "Tell one true story", detail: "Write or record a short testimony, yours or someone else's with their permission, and share it." },
    { title: "Create one piece of content", detail: "A post, a short video or a voice note that teaches or encourages. Share the link with your tribe." },
    { title: "Study one communicator", detail: "Watch someone you admire and write down three things they do well." },
    { title: "Amplify someone else", detail: "Use your platform to share another tribe member's work this week." },
  ],
  "Arts and entertainment": [
    { title: "Make something in one hour", detail: "A sketch, a verse, a melody, a design. Finished beats perfect. Share it." },
    { title: "Create from a scripture", detail: "Pick one verse and turn it into art in your medium." },
    { title: "Collaborate with another creative", detail: "Reach out to someone in the tribe and start a small piece together." },
    { title: "Show your process", detail: "Post a behind-the-scenes look at how you create." },
  ],
  "Health and wellbeing": [
    { title: "Check on one hurting person", detail: "Call or visit someone who is going through a hard time. Listen more than you speak." },
    { title: "Share one health habit", detail: "Teach the tribe one simple habit for body or mind that has helped you." },
    { title: "Rest on purpose", detail: "Take one real rest period this week and share what it did for you." },
    { title: "Volunteer an hour of care", detail: "Give an hour at a clinic, home or community centre, or support a carer." },
  ],
  "Science and technology": [
    { title: "Solve one small problem with tech", detail: "Automate a task, build a simple tool or fix something for someone. Share it." },
    { title: "Teach a non-techie", detail: "Help one person use a tool that will make their life easier." },
    { title: "Learn one new skill", detail: "Spend two hours on a course or tutorial. Share what you built or learned." },
    { title: "Pitch an idea for good", detail: "Describe one way technology could serve your community. Get feedback from the tribe." },
  ],
  "Social impact": [
    { title: "Meet one real need", detail: "Find one person in need around you this week and meet the need, however small." },
    { title: "Map your community's needs", detail: "List three problems in your area you could help with. Share the list with the tribe." },
    { title: "Rally two people", detail: "Invite two people to join you in one act of service this week." },
    { title: "Give something away", detail: "Give away time, skill or something you own to someone who needs it." },
  ],
};

const GENERAL: Challenge[] = [
  { title: "Take one step on your assignment", detail: "Do one concrete thing this week towards an assignment in your blueprint, and share it." },
  { title: "Encourage two tribe members", detail: "Reply to two posts in your tribe with real encouragement." },
  { title: "Share a lesson from the week", detail: "What did God or life teach you this week? Share it with your tribe." },
  { title: "Help someone with your gift", detail: "Use your talent or spiritual gift to help one person this week." },
];

export function defaultChallenge(sphere: string, weekStart: string): Challenge {
  const list = CHALLENGES[sphere] ?? GENERAL;
  const weeks = Math.floor(Date.parse(`${weekStart}T00:00:00Z`) / (7 * 86_400_000));
  return list[((weeks % list.length) + list.length) % list.length];
}
