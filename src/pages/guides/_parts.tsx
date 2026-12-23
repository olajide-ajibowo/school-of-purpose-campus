import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import { Button } from "@/components/ui/button.tsx";

export const reveal = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.5, ease: "easeOut" },
} as const;

export function Hero({ kicker, title, body }: { kicker: string; title: ReactNode; body: string }) {
  return (
    <section className="brand-surface relative overflow-hidden bg-primary text-primary-foreground">
      <div className="pointer-events-none absolute -left-20 -top-20 size-72 rounded-full bg-accent/30 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-24 right-0 size-80 rounded-full bg-chart-3/40 blur-3xl" />
      <div className="relative mx-auto max-w-4xl px-4 py-16 sm:py-24">
        <p className="text-sm font-semibold text-accent">{kicker}</p>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="mt-3 max-w-3xl text-balance font-serif text-4xl font-bold leading-tight sm:text-6xl"
        >
          {title}
        </motion.h1>
        <p className="mt-5 max-w-2xl text-lg text-primary-foreground/85">{body}</p>
      </div>
    </section>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <motion.section {...reveal} className="space-y-4">
      <h2 className="font-serif text-3xl font-semibold sm:text-4xl">{title}</h2>
      <div className="space-y-4 text-lg leading-relaxed text-muted-foreground">{children}</div>
    </motion.section>
  );
}

export type Qa = { q: string; a: string };

export function FaqList({ items }: { items: Qa[] }) {
  return (
    <dl className="divide-y rounded-3xl border bg-card">
      {items.map((x) => (
        <div key={x.q} className="p-5 sm:p-6">
          <dt className="text-lg font-semibold text-foreground">{x.q}</dt>
          <dd className="mt-2 text-muted-foreground">{x.a}</dd>
        </div>
      ))}
    </dl>
  );
}

export function faqSchema(items: Qa[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: items.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
  };
}

export function CtaBand({ heading, body }: { heading: string; body: string }) {
  return (
    <motion.section {...reveal} className="brand-surface relative flex flex-col items-center gap-4 overflow-hidden rounded-3xl bg-primary p-10 text-center text-primary-foreground">
      <div className="pointer-events-none absolute -top-16 left-1/2 size-56 -translate-x-1/2 rounded-full bg-accent/30 blur-3xl" />
      <h2 className="relative font-serif text-3xl font-semibold">{heading}</h2>
      <p className="relative max-w-xl text-primary-foreground/85">{body}</p>
      <Button asChild variant="secondary" size="lg" className="relative"><Link to="/admissions">Apply for free</Link></Button>
    </motion.section>
  );
}
