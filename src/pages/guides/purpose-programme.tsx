import { useMemo } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { BookOpenText, CalendarClock, Compass, GraduationCap, Rocket, Sprout, Users, type LucideIcon } from "lucide-react";
import JsonLd from "@/components/json-ld.tsx";
import { useProgrammeSummary } from "@/hooks/use-programme-summary.ts";
import { useSiteContent } from "@/lib/site-content.ts";
import { CtaBand, FaqList, Hero, Section, faqSchema, reveal, type Qa } from "./_parts.tsx";

const PHASE_ICONS: LucideIcon[] = [Sprout, Compass, BookOpenText, Rocket];

const WHAT_YOU_GET: { icon: LucideIcon; title: string; text: string }[] = [
  { icon: CalendarClock, title: "Live classes", text: "Real lecturers teach live on Zoom on Fridays and Saturdays, 7 to 9pm WAT. Join from your phone or laptop." },
  { icon: BookOpenText, title: "Lessons and readings", text: "Courses, lessons, readings, assignments and assessments, all in one place on the campus." },
  { icon: Compass, title: "Your Purpose Blueprint", text: "A guided workspace, the Prophetic Studio, where you write down your purpose and a plan to live it." },
  { icon: Users, title: "Mentors and community", text: "Submit your work and get feedback from lecturers. Meet people with a similar purpose in Purpose Square and Tribes." },
  { icon: GraduationCap, title: "Defence and certificate", text: "Present your blueprint to a panel at your Project Defence, then graduate with a certificate anyone can verify online." },
];

const FAQ: Qa[] = [
  { q: "Is the Purpose Programme really free?", a: "Yes. The classes, lessons and live sessions are free. If you finish the programme and want the official certificate, it costs ₦5,000 in Nigeria or $5 elsewhere, and you pay only after you have earned it." },
  { q: "Who can join?", a: "Everyone who wants to discover their purpose, whatever their background or beliefs. Applicants under 18 can join with their parent or guardian's consent and supervision." },
  { q: "When are the classes?", a: "Live classes run on Fridays and Saturdays, 7 to 9pm West Africa Time, on Zoom. You can study the lessons on the campus at any time." },
  { q: "Do I need to live in Lagos or Nigeria?", a: "No. School of Purpose Global is an online school. You can join the live classes and study from anywhere in the world." },
  { q: "What do I finish with?", a: "A written Purpose Blueprint for your life, the experience of presenting it at your Project Defence, and, if you choose, a certificate that anyone can check at schoolofpurposeglobal.com/verify." },
  { q: "How do I apply?", a: "Open the Admissions page, choose the Purpose Programme and fill in the short application form. The School reviews it and emails you its decision." },
];

export default function PurposeProgrammePage() {
  const summary = useProgrammeSummary();
  const t = useSiteContent();
  const phases = PHASE_ICONS.map((icon, i) => ({ icon, name: t(`about.stage${i + 1}Name`), tagline: t(`about.stage${i + 1}Tagline`), text: t(`about.stage${i + 1}Text`) }));
  const schema = useMemo(() => ({
    "@context": "https://schema.org",
    "@type": "Course",
    name: "Purpose Programme",
    description: "A free online programme where you discover your purpose through live classes, lessons, mentoring and a written Purpose Blueprint.",
    url: "https://schoolofpurposeglobal.com/purpose-programme",
    provider: { "@type": "EducationalOrganization", "@id": "https://schoolofpurposeglobal.com/#organization", name: "School of Purpose Global", sameAs: "https://schoolofpurposeglobal.com" },
    isAccessibleForFree: true,
    inLanguage: "en",
    offers: { "@type": "Offer", price: 0, priceCurrency: "NGN", category: "Free" },
    hasCourseInstance: { "@type": "CourseInstance", courseMode: "Online", courseSchedule: { "@type": "Schedule", byDay: ["https://schema.org/Friday", "https://schema.org/Saturday"], startTime: "19:00", endTime: "21:00", scheduleTimezone: "Africa/Lagos" } },
  }), []);
  const faq = useMemo(() => faqSchema(FAQ), []);

  return (
    <div>
      <JsonLd id="course" data={schema} />
      <JsonLd id="faq" data={faq} />
      <Hero
        kicker="School of Purpose Global"
        title={<>The Purpose Programme: <span className="text-accent">a free online course to discover your purpose</span></>}
        body="Live classes, real mentors and a written plan for your life. Open to everyone, from anywhere."
      />

      <div className="mx-auto max-w-4xl space-y-16 px-4 py-14">
        <Section title="What is the Purpose Programme?">
          <p>The Purpose Programme is the main programme of School of Purpose Global, an online school where people discover why they were born and learn to live it on purpose.</p>
          <p>It is for anyone asking, "What am I here for?" Students, workers, business owners, parents. People going through a hard season and people who simply want more direction.</p>
          <p>{summary}</p>
        </Section>

        <section className="space-y-6">
          <motion.h2 {...reveal} className="font-serif text-3xl font-semibold sm:text-4xl">The four phases</motion.h2>
          <ol className="grid gap-4 sm:grid-cols-2">
            {phases.map((p, i) => (
              <motion.li key={p.name} {...reveal} transition={{ ...reveal.transition, delay: i * 0.06 }} className="rounded-3xl border border-l-4 border-l-accent bg-card p-6 shadow-sm">
                <p.icon className="size-8 text-primary" aria-hidden />
                <h3 className="mt-4 text-xl font-semibold">{i + 1}. {p.name}</h3>
                <p className="text-sm font-semibold text-primary">{p.tagline}</p>
                <p className="mt-2 text-muted-foreground">{p.text}</p>
              </motion.li>
            ))}
          </ol>
        </section>

        <section className="space-y-6">
          <motion.h2 {...reveal} className="font-serif text-3xl font-semibold sm:text-4xl">What you get</motion.h2>
          <ul className="grid gap-4 sm:grid-cols-2">
            {WHAT_YOU_GET.map((x, i) => (
              <motion.li key={x.title} {...reveal} transition={{ ...reveal.transition, delay: i * 0.05 }} className={`flex gap-4 rounded-3xl bg-secondary p-6 ${i === WHAT_YOU_GET.length - 1 ? "sm:col-span-2" : ""}`}>
                <x.icon className="size-7 shrink-0 text-primary" aria-hidden />
                <div>
                  <h3 className="text-lg font-semibold text-foreground">{x.title}</h3>
                  <p className="mt-1 text-secondary-foreground">{x.text}</p>
                </div>
              </motion.li>
            ))}
          </ul>
        </section>

        <Section title="Questions people ask">
          <FaqList items={FAQ} />
          <p className="text-base">More answers in the <Link to="/help" className="text-primary underline">Help Centre</Link>, or read our guide on <Link to="/discover-your-purpose" className="text-primary underline">how to discover your purpose</Link>.</p>
        </Section>

        <CtaBand heading="Start the Purpose Programme" body="Apply in a few minutes. The School will email you its decision." />
      </div>
    </div>
  );
}
