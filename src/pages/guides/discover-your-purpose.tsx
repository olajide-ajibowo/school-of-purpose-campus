import { useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import JsonLd from "@/components/json-ld.tsx";
import { CtaBand, FaqList, Hero, Section, faqSchema, reveal, type Qa } from "./_parts.tsx";

const STEPS: { name: string; text: string; ask: string[] }[] = [
  {
    name: "Look up",
    text: "Start with the big questions. Purpose is not only about a job or a title. It is about why you exist and what your life is for.",
    ask: ["What do I believe my life is for?", "What kind of person do I want to become?", "What would I regret not doing?"],
  },
  {
    name: "Look within",
    text: "Your strengths, gifts, experiences and even your painful seasons hold clues. Write them down honestly.",
    ask: ["What do people often come to me for?", "What do I do well, even when it feels easy to me?", "Which hard experiences shaped me, and what did they teach me?"],
  },
  {
    name: "Look around",
    text: "Purpose is always for someone. Look at the problems, needs and opportunities around you that you care about.",
    ask: ["Which problem in my family, community or country do I feel strongly about?", "Who do I most want to help?", "Where can I start serving now, with what I have?"],
  },
  {
    name: "Build your blueprint",
    text: "Turn what you have discovered into a written plan: your purpose in a few sentences, the gifts you will use, the people you will serve, and your next steps.",
    ask: ["Can I explain my purpose in two or three sentences?", "What are my next three practical steps?", "Who will keep me accountable?"],
  },
  {
    name: "Live it",
    text: "Purpose grows with practice. Take small steps, review your plan, get feedback from people you trust, and keep going.",
    ask: ["What will I do this week?", "What habit do I need to build or break?", "When will I review my blueprint again?"],
  },
];

const FAQ: Qa[] = [
  { q: "What does it mean to discover your purpose?", a: "It means understanding why you were born and what your life is meant to contribute, then choosing to live by it. It is less about one perfect job and more about who you are, the gifts you carry and the people you are meant to serve." },
  { q: "Can I find my purpose at any age?", a: "Yes. Teenagers, students, workers, parents and retirees all ask this question. It is never too early or too late to start." },
  { q: "How long does it take to discover your purpose?", a: "Discovery is a journey, not a single moment. Many people gain real clarity in a few focused months of reflection, learning and guidance, then keep growing for the rest of their lives." },
  { q: "Is there a free online course that helps you find your purpose?", a: "Yes. The Purpose Programme at School of Purpose Global is free. It has live online classes, lessons, mentors and a guided Purpose Blueprint, and is open to everyone." },
  { q: "Do I need to be religious to discover my purpose?", a: "No. School of Purpose Global is open to everyone who wants to understand their purpose, whatever their background or beliefs." },
];

export default function DiscoverYourPurposePage() {
  const faq = useMemo(() => faqSchema(FAQ), []);
  const howTo = useMemo(() => ({
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: "How to discover your purpose",
    description: "Five simple steps to discover your purpose and write it down as a plan for your life.",
    step: STEPS.map((s, i) => ({ "@type": "HowToStep", position: i + 1, name: s.name, text: s.text })),
  }), []);

  return (
    <div>
      <JsonLd id="howto" data={howTo} />
      <JsonLd id="faq" data={faq} />
      <Hero
        kicker="A guide from School of Purpose Global"
        title={<>How to discover <span className="text-accent">your purpose</span></>}
        body="Not sure where your life is going? These five steps will help you see more clearly why you were born and what to do next."
      />

      <div className="mx-auto max-w-4xl space-y-16 px-4 py-14">
        <Section title="Why it matters">
          <p>Many people are busy but not sure what they are building. Knowing your purpose gives you direction for your choices, strength in hard seasons and a reason to grow.</p>
          <p>You do not have to figure it out in one day. Work through the steps below with a notebook, a little quiet time and honest answers.</p>
        </Section>

        <section className="space-y-6">
          <motion.h2 {...reveal} className="font-serif text-3xl font-semibold sm:text-4xl">Five steps to discover your purpose</motion.h2>
          <div className="relative">
            <span aria-hidden="true" className="absolute bottom-4 left-5 top-4 w-0.5 rounded-full bg-gradient-to-b from-primary via-chart-3 to-accent sm:left-7" />
            <ol className="relative space-y-5 pl-12 sm:pl-16">
              {STEPS.map((s, i) => (
                <motion.li key={s.name} {...reveal} transition={{ ...reveal.transition, delay: i * 0.05 }} className="relative">
                  <span className="absolute -left-12 top-3 flex size-10 items-center justify-center rounded-full bg-primary font-serif text-lg font-semibold text-primary-foreground shadow-lg shadow-primary/30 sm:-left-16 sm:size-14 sm:text-2xl">
                    {i + 1}
                  </span>
                  <div className="rounded-2xl border border-l-4 border-l-accent bg-card p-5 shadow-sm">
                    <h3 className="text-xl font-semibold">{s.name}</h3>
                    <p className="mt-1 text-muted-foreground">{s.text}</p>
                    <p className="mt-3 text-sm font-semibold text-foreground">Ask yourself</p>
                    <ul className="mt-1 list-disc space-y-1 pl-5 text-muted-foreground">
                      {s.ask.map((a) => <li key={a}>{a}</li>)}
                    </ul>
                  </div>
                </motion.li>
              ))}
            </ol>
          </div>
        </section>

        <Section title="Get help on the journey">
          <p>It is easier with a guide. At School of Purpose Global, the free <Link to="/purpose-programme" className="text-primary underline">Purpose Programme</Link> takes you through these steps with live classes, lecturers who give feedback, a community of people on the same journey, and a guided space to write your Purpose Blueprint.</p>
        </Section>

        <Section title="Questions people ask">
          <FaqList items={FAQ} />
        </Section>

        <CtaBand heading="Discover your purpose with us" body="Join the next cohort of the free Purpose Programme." />
      </div>
    </div>
  );
}
