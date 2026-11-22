import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { BookOpenText, Compass, Eye, Rocket, Sprout, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { useProgrammeSummary } from "@/hooks/use-programme-summary.ts";

const FOUNDER_IMAGE = "/brand/founder.jpg";

const APPROACH = [
  { name: "Look Up", text: "Build a foundational understanding of purpose and calling." },
  { name: "Look Within", text: "Explore your strengths, gifts, interests and potential." },
  { name: "Look Around", text: "See the real problems, needs and opportunities you can serve." },
  { name: "Build Your Blueprint", text: "Turn discovery into a structured plan." },
  { name: "Graduate With It", text: "Leave with a practical document and clearer next steps." },
];

const STAGES: { name: string; tagline: string; text: string; icon: LucideIcon }[] = [
  { name: "Awaken", tagline: "Look Up", text: "Ask deeper questions about purpose, meaning and direction.", icon: Sprout },
  { name: "Discover", tagline: "Look Within", text: "Explore strengths, gifts, experiences, values and areas of contribution.", icon: Compass },
  { name: "Become", tagline: "Character and Discipline", text: "Develop the knowledge, character and capabilities to pursue purpose.", icon: BookOpenText },
  { name: "Deploy", tagline: "Look Around You", text: "Translate learning into action, service, projects and real-world contribution.", icon: Rocket },
];

const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.5, ease: "easeOut" },
} as const;

function Kicker({ children }: { children: string }) {
  return <p className="text-xs font-semibold uppercase tracking-[0.3em] text-primary">{children}</p>;
}

export default function AboutPage() {
  const summary = useProgrammeSummary();
  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden bg-primary text-primary-foreground">
        <div className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full bg-accent/30 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 right-0 size-80 rounded-full bg-chart-3/40 blur-3xl" />
        <Eye className="pointer-events-none absolute -right-8 top-6 size-56 text-primary-foreground/5" />
        <div className="relative mx-auto max-w-5xl px-4 py-16 sm:py-24">
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs font-semibold uppercase tracking-[0.3em] text-accent">About the school</motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: "easeOut" }}
            className="mt-3 max-w-3xl text-balance font-serif text-4xl font-bold leading-tight sm:text-6xl"
          >
            Purpose Discovery <span className="text-accent">Starts Here.</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
            className="mt-5 max-w-2xl text-lg text-primary-foreground/85"
          >
            School of Purpose exists to help people discover purpose, develop their potential and be intentional about their contribution.
          </motion.p>
        </div>
      </section>

      <div className="mx-auto max-w-5xl space-y-20 px-4 py-14">
        {/* Approach as a vertical path */}
        <section className="space-y-8">
          <motion.div {...reveal} className="space-y-2">
            <Kicker>How it works</Kicker>
            <h2 className="text-3xl font-semibold sm:text-4xl">Our approach</h2>
          </motion.div>
          <ol className="relative space-y-5 pl-12 sm:pl-16">
            <span className="absolute bottom-4 left-5 top-4 w-0.5 rounded-full bg-gradient-to-b from-primary via-chart-3 to-accent sm:left-7" />
            {APPROACH.map((a, i) => (
              <motion.li key={a.name} {...reveal} transition={{ ...reveal.transition, delay: i * 0.05 }} className="relative">
                <span className="absolute -left-12 top-3 flex size-10 items-center justify-center rounded-full bg-primary font-serif text-lg font-semibold text-primary-foreground shadow-lg shadow-primary/30 sm:-left-16 sm:size-14 sm:text-2xl">
                  {i + 1}
                </span>
                <div className="rounded-2xl border border-l-4 border-l-accent bg-card p-5 shadow-sm">
                  <h3 className="text-xl font-semibold">{a.name}</h3>
                  <p className="mt-1 text-muted-foreground">{a.text}</p>
                </div>
              </motion.li>
            ))}
          </ol>
        </section>

        {/* Vision */}
        <motion.section {...reveal} className="rounded-3xl bg-secondary p-6 sm:p-10">
          <Kicker>Where we are headed</Kicker>
          <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Our vision</h2>
          <p className="mt-4 max-w-3xl text-lg text-secondary-foreground">
            To offer purpose education through a guided virtual learning environment, using structured programmes, teaching resources, books, assignments, community discussions and guided exercises.
          </p>
        </motion.section>

        {/* Four stages */}
        <section className="space-y-8">
          <motion.div {...reveal} className="space-y-2">
            <Kicker>Four phases</Kicker>
            <h2 className="text-3xl font-semibold sm:text-4xl">Our learning philosophy</h2>
            <p className="max-w-2xl text-muted-foreground">{summary}</p>
          </motion.div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {STAGES.map((s, i) => (
              <motion.div
                key={s.name}
                {...reveal}
                transition={{ ...reveal.transition, delay: i * 0.08 }}
                className="group relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-chart-1 p-6 text-primary-foreground shadow-lg transition-transform hover:-translate-y-1"
              >
                <span className="absolute -right-2 -top-4 font-serif text-8xl font-bold text-primary-foreground/10">0{i + 1}</span>
                <s.icon className="relative size-9 text-accent" />
                <h3 className="relative mt-6 text-lg font-bold uppercase tracking-widest">{s.name}</h3>
                <p className="relative text-sm font-semibold text-accent">{s.tagline}</p>
                <p className="relative mt-2 text-sm text-primary-foreground/85">{s.text}</p>
              </motion.div>
            ))}
          </div>
        </section>

        {/* Founder */}
        <motion.section {...reveal} className="grid items-center gap-8 md:grid-cols-[18rem_1fr] md:gap-12">
          <div className="relative mx-auto w-full max-w-xs">
            <div className="absolute -bottom-3 -right-3 size-full rounded-3xl bg-accent" />
            <img src={FOUNDER_IMAGE} alt="Olajide Ajibowo, Esq." loading="lazy" width={800} height={1000} className="relative aspect-[4/5] w-full rounded-3xl object-cover object-top shadow-xl" />
          </div>
          <div className="space-y-3">
            <Kicker>Founder</Kicker>
            <h2 className="text-3xl font-semibold sm:text-4xl">Olajide Ajibowo, Esq.</h2>
            <p className="text-muted-foreground">
              Olajide Ajibowo is a lawyer, author, teacher, and purpose-development advocate. His work explores purpose, personal development, calling, identity, and the practical process of helping people understand their potential and use it meaningfully. As an author, he has written over ten books spanning purpose and personal development. His teaching and writing reflect a commitment to helping individuals move beyond passive inspiration towards greater understanding, intentional growth, and purposeful action. Through School of Purpose, he seeks to develop a learning environment where people can explore their purpose, engage with structured teachings, develop their ideas, and build a practical blueprint for their lives.
            </p>
          </div>
        </motion.section>

        <motion.section {...reveal} className="relative flex flex-col items-center gap-4 overflow-hidden rounded-3xl bg-primary p-10 text-center text-primary-foreground">
          <div className="pointer-events-none absolute -top-16 left-1/2 size-56 -translate-x-1/2 rounded-full bg-accent/30 blur-3xl" />
          <h2 className="relative text-3xl font-semibold">Begin the journey</h2>
          <Button asChild variant="secondary" size="lg" className="relative"><Link to="/admissions">Explore Programmes</Link></Button>
        </motion.section>
      </div>
    </div>
  );
}
