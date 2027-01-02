// What the engagement emails say. Each builder takes one person's real details and returns a
// finished email. No database access here, so the wording is easy to read and change.
import { answerChips, button, eventCard, hero, label, lagosTime, letter, list, page, proof, signature, timeline } from "../lib/emailDesign.ts";

export type Facts = {
  firstName: string;
  studentCount: number;
  joinedThisWeek: number;
  tribes: { name: string; members: number }[];
  purposeHour: { title: string; startsAt: string; host: string } | null;
  blueprintWritten: number;
  blueprintTotal: number;
  registered?: boolean;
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
        html: page("Is anything getting in the way?", [
          hero({ kicker: "Two weeks in", title: "Is anything getting in the way?", sub: "One honest answer helps me make this school better for you." }),
          letter([`Hi ${n},`, "It's been two weeks since you joined, and I noticed you haven't had much chance to settle in yet. That's completely fine. Life is busy.", "I'd love to know what would help. Pick the one that fits:"]),
          answerChips({ firstName: n, replyTo: "hello@schoolofpurposeglobal.com", answers: ["Something on the campus is confusing", "I have a question about the programme", "It's a hard season right now", "I'm fine, just busy"] }),
          signature({ closing: "I read every reply myself,", ps: "Prefer your own words? Just hit reply. Even one line helps." }),
        ]),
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

// December 2026 seasonal emails. The free-books offer runs until OFFER_ENDS.
export const OFFER_ENDS = "6 January";

export function holidayEmail(f: Facts): Built {
  const n = f.firstName;
  return {
    subject: `${n}, the Library is open. Every book is free this Christmas`,
    preheader: `Every book in the campus Library is free until ${OFFER_ENDS}. Here are 12 days to unwrap your purpose.`,
    html: page(`Every book in the campus Library is free until ${OFFER_ENDS}.`, [
      hero({ kicker: "A Christmas gift from the School", title: "Unwrap the gift you were born with.", sub: `Every book in the campus Library is free until ${OFFER_ENDS}.` }),
      letter([
        `Dear ${n},`,
        "December slows everything down. The office closes, the roads clear, and for a few days there is finally room to think.",
        "So we are opening the Library. **Every book, free, until " + OFFER_ENDS + ".** No codes, no catch. Sign in and read.",
        "And because a holiday can disappear in a blur of rice and visitors, here is a simple plan: twelve small steps, one a day, from Christmas to the new year. Each takes less than twenty minutes.",
      ]),
      label("The 12 Days of Purpose"),
      list([
        { title: "Days 1–3: Read", sub: "Start Everybody is Born Pregnant in the Library. Three chapters, three days." },
        { title: "Days 4–6: Ask", sub: "Ask BOWO the questions you have never said out loud about your life." },
        { title: "Days 7–9: Write", sub: "Open your Prophetic Blueprint and fill in Purpose, Calling and one Assignment." },
        { title: "Days 10–12: Share", sub: "Tell your Tribe on Purpose Square one thing you discovered this year." },
      ]),
      button("Open the Library", "/library", `Free until ${OFFER_ENDS}.`),
      crowd(f),
      signature({ closing: "Merry Christmas, and see you inside,", ps: `Classes for the January cohort begin on Friday 22 January. Use the holiday to arrive ready, and bring a friend who has been asking what they're here for.` }),
    ]),
    text: `Dear ${n},\n\nEvery book in the campus Library is free until ${OFFER_ENDS}. No codes, no catch.\n\nThe 12 Days of Purpose:\nDays 1–3: Read Everybody is Born Pregnant.\nDays 4–6: Ask BOWO your biggest questions.\nDays 7–9: Write your Prophetic Blueprint.\nDays 10–12: Share one discovery with your Tribe.\n\nOpen the Library: https://schoolofpurposeglobal.com/library\n\nMerry Christmas,\nOlajide Ajibowo`,
  };
}

export function christmasDayEmail(f: Facts): Built {
  const n = f.firstName;
  return {
    subject: `Merry Christmas, ${n}`,
    preheader: "He was born with a purpose. So were you.",
    html: page("He was born with a purpose. So were you.", [
      hero({ kicker: "25 December", title: "He was born with a purpose. So were you." }),
      letter([
        `Dear ${n},`,
        "Before the manger, before the shepherds, before the star, the purpose was already spoken: *“For unto us a child is born… and the government shall be upon his shoulder.”* (Isaiah 9:6)",
        "Jesus did not arrive and then go looking for a reason. He was born carrying one.",
        "That is the whole message of this School. **Everybody is born pregnant**, carrying something heaven placed in them before their first breath. Christmas is the proof that God sends nobody into the world empty-handed.",
        "So today, between the food and the family photos, take one quiet minute and ask: *what did I come carrying?*",
        "Thank you for being part of this campus this year. It has been an honour to walk with you.",
      ]),
      button("Unwrap your Blueprint", "/blueprint", `Every Library book is still free until ${OFFER_ENDS}.`),
      signature({ closing: "Merry Christmas, from my family to yours,", ps: "If someone at your table keeps asking why they're here, forward them this email. Admission to the January cohort is free." }),
    ]),
    text: `Dear ${n},\n\nBefore the manger, the purpose was already spoken: "For unto us a child is born… and the government shall be upon his shoulder." (Isaiah 9:6)\n\nJesus was born carrying a purpose. So were you. Everybody is born pregnant.\n\nTake one quiet minute today and ask: what did I come carrying?\n\nUnwrap your Blueprint: https://schoolofpurposeglobal.com/blueprint\n\nMerry Christmas,\nOlajide Ajibowo`,
  };
}

export function newYearEmail(f: Facts): Built {
  const n = f.firstName;
  return {
    subject: `Happy New Year, ${n}`,
    preheader: "A new year, and a new thing God is doing in you.",
    html: page("A new year, and a new thing God is doing in you.", [
      hero({ kicker: "1 January 2027", title: "Happy New Year.", sub: "A new year, and a new thing God is doing in you." }),
      letter([
        `Dear ${n},`,
        "Happy New Year from all of us at the School of Purpose.",
        "As the year turns, one promise keeps coming back to me: *“Behold, I will do a new thing; now it shall spring forth; shall ye not know it?”* (Isaiah 43:19)",
        "God does not start a new year with nothing. He starts it with what He already placed in you. **Everybody is born pregnant**, and this year can be the year what you carry finally comes to birth.",
        "So before the resolutions and the busy weeks, take one quiet minute and ask: *what am I here to do this year?* Then write it down in your Prophetic Blueprint, so you can see it and walk in it.",
        "Thank you for being part of this campus. It has been an honour to walk with you, and I can't wait to see what this year brings.",
      ]),
      button("Write my Blueprint", "/blueprint", `Every Library book is still free until ${OFFER_ENDS}.`),
      signature({ closing: "Happy New Year, from my family to yours,", ps: "If someone you love is starting this year asking why they're here, forward them this email." }),
    ]),
    text: `Dear ${n},\n\nHappy New Year from all of us at the School of Purpose.\n\n"Behold, I will do a new thing; now it shall spring forth; shall ye not know it?" (Isaiah 43:19)\n\nGod starts the new year with what He already placed in you. Everybody is born pregnant, and this year can be the year what you carry comes to birth.\n\nTake one quiet minute and ask: what am I here to do this year? Then write it in your Prophetic Blueprint.\n\nWrite my Blueprint: https://schoolofpurposeglobal.com/blueprint\n\nEvery Library book is still free until ${OFFER_ENDS}.\n\nHappy New Year,\nOlajide Ajibowo`,
  };
}

export function classPrepEmail(f: Facts): Built {
  const n = f.firstName;
  const reg = f.registered !== false;
  const items = reg
    ? [
        { title: "1. Watch the campus video tour", sub: "About 9 minutes. It walks you through every part of the website, so you know where everything is." },
        { title: "2. Start your first lesson", sub: "Open Learn and begin with 1.1.1, Everybody Is Born Pregnant. Each lesson has a video and lesson notes you can read or download." },
        { title: "3. Check your class date and time", sub: "Open Classes to see when your first class is, and put it in your calendar so you don't miss it." },
      ]
    : [
        { title: "1. Register for class", sub: "You have a campus account, but you have not registered for a class yet. Open Admissions and register so your place is kept." },
        { title: "2. Watch the campus video tour", sub: "About 9 minutes. It walks you through every part of the website, so you know where everything is." },
        { title: "3. Put class times in your calendar", sub: "Live classes run on Fridays and Saturdays, 7 to 9pm WAT." },
      ];
  const intro = reg
    ? ["Classes are coming, and I want you to walk into your first one ready, not rushing.", "Here are the top 3 things to do before classes start. Each one takes only a few minutes."]
    : ["Classes are coming, and I don't want you to miss out.", "You have not registered for a class yet. Here are the top 3 things to do before classes start, and the first one is to register."];
  const cta = reg ? button("Watch the video tour", "/help#campus-tour", "Tap a chapter to jump straight to the part you need.") : button("Register for class", "/admissions");
  const extra = reg ? [] : [`<tr><td style="padding:0 44px 6px;text-align:center;font-family:Helvetica,Arial,sans-serif;font-size:14px"><a href="https://schoolofpurposeglobal.com/help#campus-tour" style="color:#4a1a7a;font-weight:600">Watch the video tour</a></td></tr>`];
  return {
    subject: reg ? `${n}, are you getting set for classes?` : `${n}, have you registered for class?`,
    preheader: "Here are the top 3 things you need before classes start.",
    html: page("Here are the top 3 things you need before classes start.", [
      hero({ kicker: "Getting set for classes", title: "Are you getting set for classes?", sub: "Here are the top 3 things you need before classes start." }),
      letter([`Dear ${n},`, ...intro]),
      label("Your top 3 before classes"),
      list(items),
      cta,
      ...extra,
      signature({ closing: "See you in class,", ps: "Stuck on anything? Email us at hello@schoolofpurposeglobal.com, or send us a WhatsApp message on +2348139358527." }),
    ]),
    text: `Dear ${n},\n\n${intro.join("\n\n")}\n\nYour top 3 before classes:\n\n${items.map((i) => `${i.title}\n${i.sub}`).join("\n\n")}\n\n${reg ? "Watch the video tour: https://schoolofpurposeglobal.com/help#campus-tour\nStart your first lesson: https://schoolofpurposeglobal.com/learn\nSee your classes: https://schoolofpurposeglobal.com/classes" : "Register for class: https://schoolofpurposeglobal.com/admissions\nWatch the video tour: https://schoolofpurposeglobal.com/help#campus-tour"}\n\nSee you in class,\nOlajide Ajibowo`,
  };
}
