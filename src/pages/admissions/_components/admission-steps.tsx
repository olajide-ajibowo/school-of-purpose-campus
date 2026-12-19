import { motion, useReducedMotion } from "motion/react";

const STEPS = [
  { title: "Claim a seat", hint: "Pick an open cohort" },
  { title: "Tell us your story", hint: "A short, honest form" },
  { title: "Get your letter", hint: "Admission arrives by email" },
  { title: "Walk in", hint: "Join your first live class" },
];

// The admission journey in four steps, numbered in italic serif.
export default function AdmissionSteps() {
  const reduce = useReducedMotion();
  return (
    <section aria-labelledby="how-it-works">
      <h2 id="how-it-works" className="sr-only">How admission works</h2>
      <ol className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        {STEPS.map(({ title, hint }, i) => (
          <motion.li
            key={title}
            initial={reduce ? false : { opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.08, duration: 0.4, ease: "easeOut" }}
            className="rounded-[20px] border border-foreground/10 bg-card p-5 dark:border-white/10"
          >
            <span className="block font-serif text-4xl italic leading-none text-primary">{i + 1}</span>
            <p className="mt-3 font-semibold">{title}</p>
            <p className="text-sm text-muted-foreground">{hint}</p>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
