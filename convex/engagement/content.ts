// What the engagement emails say. Each builder takes one person's real details and returns a
// finished email. No database access here, so the wording is easy to read and change.
import { button, eventCard, hero, label, lagosTime, letter, list, page, plainNote, proof, signature, timeline } from "../lib/emailDesign.ts";

export type Facts = {
  firstName: string;
  studentCount: number;
  joinedThisWeek: number;
  tribes: { name: string; members: number }[];
  purposeHour: { title: string; startsAt: string; host: string } | null;
  blueprintWritten: number;
  blueprintTotal: number;
};

export type Built = { subject: string; preheader: string; html: string; text: string };

const ph = (f: Facts) => f.purposeHour ? lagosTime(f.purposeHour.startsAt) : "Sunday, 8pm Lagos time";
const crowd = (f: Facts) => proof(`${f.studentCount} people are on this journey with you.`, f.joinedThisWeek > 1 ? `${f.joinedThisWeek} joined this week.` : undefined);
const tribeRows = (f: Facts) => f.tribes.slice(0, 4).map((t) => ({ title: t.name, sub: `${t.members} ${t.members === 1 ? "member" : "members"}` }));

export const WELCOME_STEPS = ["welcome", "tribe", "bowo", "purposeHour", "firstPost", "blueprint", "checkIn"] as const;
export type WelcomeStep = (typeof WELCOME_STEPS)[number];

export const STEP_LABELS: Record<WelcomeStep, string> = {
  welcome: "1. Welcome (on sign-up)",
  tribe: "2. Find your tribe (day 2)",
  bowo: "3. Meet BOWO (day 3)",
  purposeHour: "4. Purpose Hour invite (before their first Sunday)",
  firstPost: "5. First post on the Square (day 7)",
  blueprint: "6. Start the Blueprint (day 9)",
  checkIn: "7. A quick question from Olajide (day 14)",
};

export function welcomeEmail(step: WelcomeStep, f: Facts): Built {
  const n = f.firstName;
  switch (step) {
    case "welcome":
      return {
        subject: `${n}, your seat is saved`,
        preheader: `You're in. Here's your first week, and a live room on ${ph(f)}.`,
        html: page(`You're in. Here's your first week.`, [
          hero({ kicker: `Welcome, ${n}.`, title: "Everybody is born pregnant.", sub: "You're carrying something the world is waiting for. Let's find out what it is." }),
          letter([`${n}, I'm so glad you're here.`, "Most people spend their whole lives sensing they were made for more, without ever putting words to it. Over the next thirteen weeks, you will.", "Here's your first week. Small steps, one at a time."]),
          timeline([
            { when: "Today", title: "Find your tribe", body: "A small group who'll walk this with you, led by elders who'll learn your name.", accent: "next" },
            { when: "Tomorrow", title: "Ask BOWO your biggest question", body: "Our purpose companion listens, then asks the question that gets you thinking." },
            { when: ph(f), title: "Purpose Hour, live", body: "A voice room with me and the campus. Just listen, or raise your hand.", accent: "live" },
          ]),
          button("Start day one", "/square?tab=tribes", "Takes about two minutes."),
          crowd(f),
          signature({ ps: "Hit reply and tell me one thing you've always felt you were made to do. I read every message." }),
        ]),
        text: `${n}, I'm so glad you're here.\n\nYour first week:\n- Today: find your tribe\n- Tomorrow: ask BOWO your biggest question\n- ${ph(f)}: Purpose Hour, live\n\nStart here: https://schoolofpurposeglobal.com/square?tab=tribes\n\nOlajide Ajibowo`,
      };
    case "tribe":
      return {
        subject: "You weren't meant to do this alone",
        preheader: f.tribes[0] ? `${f.tribes[0].members} people in ${f.tribes[0].name} are already talking.` : "Your tribe is waiting.",
        html: page("Your tribe is waiting.", [
          hero({ kicker: `${n}, a word about company.`, title: "Purpose grows in community.", sub: "Every great purpose story has a company of people around it." }),
          letter(["Tribes are small groups on the campus, each led by elders. They're where people share wins, pray for one another and keep each other going when the week gets hard.", "Pick the one that sounds most like you. You can always move later."]),
          label("Tribes on campus"),
          list(tribeRows(f)),
          button("Find my tribe", "/square?tab=tribes"),
          signature({ closing: "Rooting for you," }),
        ]),
        text: `${n}, tribes are small groups on the campus, each led by elders. Pick yours: https://schoolofpurposeglobal.com/square?tab=tribes\n\nOlajide`,
      };
    case "bowo":
      return {
        subject: "What would you ask if you knew you'd get an honest answer?",
        preheader: "BOWO is awake. Even at 2am.",
        html: page("BOWO is awake. Even at 2am.", [
          hero({ kicker: `${n}, meet BOWO.`, title: "Ask the question you've been carrying.", sub: "BOWO is the school's purpose companion." }),
          letter([
            "Most of us have a question we've never said out loud. *Am I wasting my life? What am I actually good at? Is this my calling, or just a job?*",
            "BOWO won't give you a quick answer. It listens, and then it asks the question that helps you see. Here's how a conversation can start:",
            "**You:** I'm 27 and I still don't know what I'm supposed to do with my life.\n**BOWO:** That restlessness is worth listening to. Let's start here: what problem in the world bothers you more than it seems to bother other people?",
          ]),
          button("Ask BOWO", "/bowo", "Private. Only you see your conversations."),
          signature({ closing: "Go on, ask it something," }),
        ]),
        text: `${n}, BOWO is the school's purpose companion. Ask it the question you've been carrying: https://schoolofpurposeglobal.com/bowo\n\nOlajide`,
      };
    case "purposeHour":
      return {
        subject: `${f.purposeHour ? "Sunday, 8pm" : "This Sunday"}: pull up a chair`,
        preheader: f.purposeHour ? `This week: ${f.purposeHour.title}` : "Purpose Hour, live on the Square.",
        html: page("Purpose Hour is live this Sunday.", [
          hero({ kicker: `${n}, you're invited.`, title: "Purpose Hour.", sub: "One hour every Sunday night. Real conversations about purpose, live." }),
          letter(["Every Sunday at 8pm Lagos time, the campus gathers in a live voice room on Purpose Square. I bring a question, and we talk it through together.", "You don't need a camera, and you don't have to speak. Most people just listen the first time. When you're ready, raise your hand."]),
          eventCard({ title: f.purposeHour?.title ?? "Purpose Hour", when: ph(f), host: f.purposeHour?.host ?? "Olajide Ajibowo", note: "Come and listen, or raise your hand to speak." }),
          button("Remind me on Sunday", "/square"),
          signature({ closing: "Save me a seat," }),
        ]),
        text: `${n}, Purpose Hour is live every Sunday at 8pm Lagos time on Purpose Square. Join here: https://schoolofpurposeglobal.com/square\n\nOlajide`,
      };
    case "firstPost":
      return {
        subject: "The campus would love to hear from you",
        preheader: "One line is enough.",
        html: page("One line is enough.", [
          hero({ kicker: `${n}, say hello.`, title: "One line is enough.", sub: "Purpose Square is where the campus talks." }),
          letter(["You've been here a week. People on the Square are sharing wins, asking questions and praying for one another, and your voice belongs in there too.", "Not sure what to say? Try one of these:", "• *\"Hi, I'm " + n + ". I joined because…\"*\n• *\"One thing I'm believing God for this month is…\"*\n• *\"A small win this week:…\"*"]),
          button("Post on the Square", "/square"),
          crowd(f),
          signature({ closing: "We're listening," }),
        ]),
        text: `${n}, say hello on Purpose Square. One line is enough: https://schoolofpurposeglobal.com/square\n\nOlajide`,
      };
    case "blueprint":
      return {
        subject: "Your life, written down in one line",
        preheader: "It's easier than you think.",
        html: page("It's easier than you think.", [
          hero({ kicker: `${n}, a small step.`, title: "Write the first line.", sub: "Your Prophetic Blueprint is a written plan for your life. It starts with one sentence." }),
          letter(["By the end of the programme you'll have a Blueprint: what you're here for, who you're called to, and what you'll do about it. You'll present it at your Defence.", "It sounds big, so most people put it off. Don't. Open the first section and write one honest sentence. You can change it as many times as you like, and only you and your lecturers can see it."]),
          timeline([
            { when: "Section 1", title: "My purpose in one line", body: "What problem were you born to solve?", accent: "next" },
            { when: "Later", title: "The rest, one course at a time", body: `${f.blueprintTotal} short sections that build as you learn.` },
          ]),
          button("Write my first line", "/blueprint", "Saves as you type."),
          signature({ closing: "One line today," }),
        ]),
        text: `${n}, your Prophetic Blueprint starts with one sentence. Write it here: https://schoolofpurposeglobal.com/blueprint\n\nOlajide`,
      };
    case "checkIn":
      return {
        subject: `${n}, a quick question from me`,
        preheader: "Is anything getting in the way?",
        html: plainNote([`Hi ${n},`, "It's been two weeks since you joined, and I noticed you haven't had much chance to settle in yet. That's completely fine. Life is busy.", "Can I ask: is anything getting in the way? Something confusing on the campus, a question about the programme, or just a hard season?", "Just hit reply and tell me. Even one line helps, and it comes straight to me."]),
        text: `Hi ${n},\n\nIt's been two weeks since you joined. Is anything getting in the way? Just reply and tell me. Even one line helps.\n\nOlajide`,
      };
  }
}

// The Monday Letter: the founder's words at the top, campus life underneath.
export function mondayLetterEmail(o: { title: string; body: string }, f: Facts): Built {
  const paragraphs = o.body.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return {
    subject: `Olajide: ${o.title}`,
    preheader: paragraphs[0]?.slice(0, 110) ?? "A word for the week.",
    html: page(paragraphs[0]?.slice(0, 110) ?? "A word for the week.", [
      hero({ kicker: "A word for the week", title: o.title }),
      letter([`Dear ${f.firstName},`, ...paragraphs]),
      signature({ closing: "With you on the journey," }),
      label("This week on campus"),
      eventCard({ title: f.purposeHour?.title ?? "Purpose Hour", when: ph(f), host: f.purposeHour?.host ?? "Olajide Ajibowo", note: "Live on Purpose Square. Listen, or raise your hand." }),
      button("Continue where I stopped", "/learn"),
      `<tr><td style="height:34px"></td></tr>`,
    ]),
    text: `Dear ${f.firstName},\n\n${paragraphs.join("\n\n")}\n\nOlajide Ajibowo\n\nPurpose Hour: ${ph(f)}\nhttps://schoolofpurposeglobal.com/learn`,
  };
}
