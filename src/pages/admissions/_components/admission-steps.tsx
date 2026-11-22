import { motion } from "motion/react";
import { GraduationCap, MailCheck, MousePointerClick, PenLine } from "lucide-react";

const STEPS = [
  { icon: MousePointerClick, title: "Pick a cohort", hint: "Choose the dates that suit you", tone: "bg-primary/10 text-primary" },
  { icon: PenLine, title: "Fill the form", hint: "About two minutes", tone: "bg-accent/30 text-accent-foreground" },
  { icon: MailCheck, title: "Get approved", hint: "Your letter arrives by email", tone: "bg-chart-3/15 text-chart-3" },
  { icon: GraduationCap, title: "Start learning", hint: "Courses, live classes and more", tone: "bg-chart-5/15 text-chart-5" },
];

// The admission journey as four simple, numbered steps.
export default function AdmissionSteps() {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">How it works</h2>
      <ol className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {STEPS.map(({ icon: Icon, title, hint, tone }, i) => (
          <motion.li
            key={title}
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 + i * 0.08, duration: 0.4, ease: "easeOut" }}
            className="relative rounded-2xl border border-foreground/10 bg-card p-4 shadow-sm"
          >
            <span className="absolute right-3 top-3 font-serif text-2xl font-semibold text-foreground/10">{i + 1}</span>
            <span className={`mb-3 flex size-10 items-center justify-center rounded-xl ${tone}`}>
              <Icon className="size-5" />
            </span>
            <p className="font-semibold">{title}</p>
            <p className="text-xs text-muted-foreground">{hint}</p>
          </motion.li>
        ))}
      </ol>
    </section>
  );
}
