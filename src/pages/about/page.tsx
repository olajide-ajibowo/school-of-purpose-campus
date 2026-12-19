import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { BookOpenText, Compass, Eye, Rocket, Sprout, type LucideIcon } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import BowoInvite from "@/components/bowo-invite.tsx";
import { useProgrammeSummary } from "@/hooks/use-programme-summary.ts";
import { useSiteContent } from "@/lib/site-content.ts";

const STAGE_ICONS: LucideIcon[] = [Sprout, Compass, BookOpenText, Rocket];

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
  const t = useSiteContent();
  const APPROACH = [1, 2, 3, 4, 5].map((n) => ({ name: t(`about.approach${n}Name`), text: t(`about.approach${n}Text`) }));
  const STAGES = STAGE_ICONS.map((icon, i) => ({ icon, name: t(`about.stage${i + 1}Name`), tagline: t(`about.stage${i + 1}Tagline`), text: t(`about.stage${i + 1}Text`) }));
  return (
    <div>
      {/* Hero */}
      <section className="brand-surface relative overflow-hidden bg-primary text-primary-foreground">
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
            {t("about.heroTitle1")} <span className="text-accent">{t("about.heroTitle2")}</span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.15, ease: "easeOut" }}
            className="mt-5 max-w-2xl text-lg text-primary-foreground/85"
          >
            {t("about.heroBody")}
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
          <div className="relative">
          <span aria-hidden="true" className="absolute bottom-4 left-5 top-4 w-0.5 rounded-full bg-gradient-to-b from-primary via-chart-3 to-accent sm:left-7" />
          <ol className="relative space-y-5 pl-12 sm:pl-16">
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
          </div>
        </section>

        {/* Vision */}
        <motion.section {...reveal} className="rounded-3xl bg-secondary p-6 sm:p-10">
          <Kicker>Where we are headed</Kicker>
          <h2 className="mt-2 text-3xl font-semibold sm:text-4xl">Our vision</h2>
          <p className="mt-4 max-w-3xl whitespace-pre-line text-lg text-secondary-foreground">{t("about.vision")}</p>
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
                className="brand-surface group relative overflow-hidden rounded-3xl bg-gradient-to-br from-primary to-chart-1 p-6 text-primary-foreground shadow-lg transition-transform hover:-translate-y-1"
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

        <div className="overflow-hidden rounded-3xl"><BowoInvite /></div>

        {/* Founder */}
        <motion.section {...reveal} className="grid items-center gap-8 md:grid-cols-[18rem_1fr] md:gap-12">
          <div className="relative mx-auto w-full max-w-xs">
            <div className="absolute -bottom-3 -right-3 size-full rounded-3xl bg-accent" />
            <img src={t("about.founderImage")} alt={t("about.founderName")} loading="lazy" width={800} height={1000} className="relative aspect-[4/5] w-full rounded-3xl object-cover object-top shadow-xl" />
          </div>
          <div className="space-y-3">
            <Kicker>Founder</Kicker>
            <h2 className="text-3xl font-semibold sm:text-4xl">{t("about.founderName")}</h2>
            <p className="whitespace-pre-line text-muted-foreground">{t("about.founderBio")}</p>
          </div>
        </motion.section>

        <motion.section {...reveal} className="brand-surface relative flex flex-col items-center gap-4 overflow-hidden rounded-3xl bg-primary p-10 text-center text-primary-foreground">
          <div className="pointer-events-none absolute -top-16 left-1/2 size-56 -translate-x-1/2 rounded-full bg-accent/30 blur-3xl" />
          <h2 className="relative text-3xl font-semibold">{t("about.ctaHeading")}</h2>
          <Button asChild variant="secondary" size="lg" className="relative"><Link to="/admissions">{t("about.ctaButton")}</Link></Button>
        </motion.section>
      </div>
    </div>
  );
}
