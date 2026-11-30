import { useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Quote, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils.ts";

type Testimonial = { name: string; role: string; highlight: string; quote: string };

// Sample wording for now; the school will replace each quote with the student's own words.
const TESTIMONIALS: Testimonial[] = [
  { name: "Atere Victoria", role: "Awaken student", highlight: "I can finally explain what I'm here for.", quote: "Honestly, I came in thinking purpose was just a nice word people use in church. A few weeks in, I could finally explain what I'm here for without stammering. That alone was worth it." },
  { name: "Simisola Ogunleye", role: "Discover student", highlight: "Nobody tells you who you are. You see it yourself.", quote: "What I love is that nobody tells you who you are. The lecturers keep asking good questions until you see it yourself. I've filled more pages in my journal than I did all last year." },
  { name: "Maraima Afua", role: "Become student", highlight: "Camera off, and I still felt like I was in the room.", quote: "I joined the live classes from my phone during lunch breaks. Audio only, camera off, and I still felt like I was in the room. The routines module changed how I plan my week." },
  { name: "Zeina Otonjo", role: "Deploy student", highlight: "I'm now actually doing it, not just talking about it.", quote: "I had so many ideas and no direction. Building my blueprint helped me drop the noise and focus on the one thing I keep coming back to. I'm now actually doing it, not just talking about it." },
  { name: "Bervely", role: "Awaken student", highlight: "It feels like people who genuinely want you to win.", quote: "I was nervous at first because I thought it would feel like school school. It doesn't. It feels like a conversation with people who genuinely want you to win." },
  { name: "Louisa Maya", role: "Discover student", highlight: "BOWO didn't preach at me. It helped me think.", quote: "BOWO AI surprised me. I typed out something I'd never said out loud, and it didn't preach at me. It just helped me think. Then my lecturer took it from there." },
];

// Where each bubble floats on large screens, plus its size and drift timing.
const BUBBLES = [
  { pos: "lg:left-[2%] lg:top-[6%]", size: "size-20 lg:size-24", drift: 6 },
  { pos: "lg:left-[9%] lg:top-[44%]", size: "size-16 lg:size-20", drift: 7.5 },
  { pos: "lg:left-[1%] lg:bottom-[4%]", size: "size-18 lg:size-[5.5rem]", drift: 6.8 },
  { pos: "lg:right-[3%] lg:top-[4%]", size: "size-16 lg:size-20", drift: 7.2 },
  { pos: "lg:right-[10%] lg:top-[42%]", size: "size-20 lg:size-24", drift: 6.4 },
  { pos: "lg:right-[2%] lg:bottom-[6%]", size: "size-16 lg:size-[4.5rem]", drift: 8 },
] as const;

const TINTS = [
  "from-accent to-chart-2 text-accent-foreground",
  "from-chart-3 to-chart-1 text-primary-foreground",
  "from-chart-4 to-accent text-accent-foreground",
  "from-chart-1 to-chart-3 text-primary-foreground",
  "from-chart-2 to-chart-5 text-accent-foreground",
  "from-chart-3 to-chart-4 text-accent-foreground",
] as const;

const ROTATE_SECONDS = 7;

const initials = (name: string) => name.split(" ").map((p) => p[0]).join("").slice(0, 2);

function StoryBubble({ t, i, active, onSelect }: { t: Testimonial; i: number; active: boolean; onSelect: () => void }) {
  const reduce = useReducedMotion();
  const b = BUBBLES[i % BUBBLES.length]!;
  return (
    <motion.button
      type="button"
      onClick={onSelect}
      aria-label={`Read ${t.name}'s story`}
      aria-pressed={active}
      initial={{ opacity: 0, scale: 0.4 }}
      whileInView={{ opacity: 1, scale: 1 }}
      viewport={{ once: true }}
      transition={{ delay: 0.15 + i * 0.08, type: "spring", stiffness: 180, damping: 14 }}
      className={cn("group relative flex cursor-pointer flex-col items-center gap-2 lg:absolute", b.pos)}
    >
      <motion.span
        animate={reduce ? undefined : { y: [0, -14, 0], x: [0, i % 2 ? 6 : -6, 0] }}
        transition={{ duration: b.drift, repeat: Infinity, ease: "easeInOut" }}
        className="relative flex flex-col items-center gap-2"
      >
        <span className="relative">
          {active && (
            <motion.span
              layoutId="story-ring"
              className="absolute -inset-2 rounded-full border-2 border-accent shadow-[0_0_32px_rgb(120_230_150/0.55)]"
              transition={{ type: "spring", stiffness: 260, damping: 24 }}
            />
          )}
          <span
            className={cn(
              "relative flex items-center justify-center rounded-full bg-gradient-to-br font-serif text-lg font-semibold shadow-[inset_0_-6px_14px_rgb(0_0_0/0.18),inset_0_6px_14px_rgb(255_255_255/0.35),0_14px_30px_-10px_rgb(0_0_0/0.5)] transition-transform duration-300 group-hover:scale-110",
              b.size,
              TINTS[i % TINTS.length],
            )}
          >
            {/* Glossy highlight makes it read as a bubble. */}
            <span aria-hidden="true" className="absolute left-[22%] top-[14%] h-[22%] w-[34%] rotate-[-25deg] rounded-full bg-white/45 blur-[1px]" />
            {initials(t.name)}
          </span>
        </span>
        <span className={cn("text-xs font-medium text-primary-foreground/70 transition-colors group-hover:text-primary-foreground", active && "text-accent")}>
          {t.name.split(" ")[0]}
        </span>
      </motion.span>
    </motion.button>
  );
}

function FeaturedStory({ t, index, paused, onDone }: { t: Testimonial; index: number; paused: boolean; onDone: () => void }) {
  return (
    <div className="relative mx-auto w-full max-w-xl">
      <div className="relative overflow-hidden rounded-[2rem] bg-card p-7 text-card-foreground shadow-[0_30px_80px_-30px_rgb(0_0_0/0.6)] sm:p-9">
        <Quote className="absolute -right-4 -top-4 size-20 rotate-180 text-accent/20 sm:size-28" aria-hidden="true" />
        <AnimatePresence mode="wait">
          <motion.figure
            key={t.name}
            initial={{ opacity: 0, y: 16, filter: "blur(6px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            exit={{ opacity: 0, y: -12, filter: "blur(6px)" }}
            transition={{ duration: 0.45, ease: "easeOut" }}
            className="relative min-h-[17rem] space-y-4 sm:min-h-[15rem]"
          >
            <p className="text-balance pr-8 font-serif text-2xl font-semibold leading-snug text-primary sm:text-[1.7rem]">
              {`“${t.highlight}”`}
            </p>
            <blockquote className="text-[15px] leading-relaxed text-muted-foreground">{t.quote}</blockquote>
            <figcaption className="flex items-center gap-3 pt-2">
              <span aria-hidden="true" className={cn("flex size-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br font-serif text-sm font-semibold", TINTS[index % TINTS.length])}>
                {initials(t.name)}
              </span>
              <span className="min-w-0">
                <span className="block truncate font-semibold">{t.name}</span>
                <span className="block text-xs text-muted-foreground">{t.role}</span>
              </span>
            </figcaption>
          </motion.figure>
        </AnimatePresence>
        {/* Timer bar: when it fills, the next story is shown. */}
        <div className="absolute inset-x-0 bottom-0 h-1 bg-muted">
          {!paused && (
            <motion.div
              key={index}
              initial={{ width: "0%" }}
              animate={{ width: "100%" }}
              transition={{ duration: ROTATE_SECONDS, ease: "linear" }}
              onAnimationComplete={onDone}
              className="h-full bg-gradient-to-r from-accent to-chart-2"
            />
          )}
        </div>
      </div>
      {/* Speech-bubble tail */}
      <span aria-hidden="true" className="absolute -bottom-3 left-14 size-7 rotate-45 rounded-[0.4rem] bg-card" />
    </div>
  );
}

function QuoteRiver() {
  const reduce = useReducedMotion();
  const row = [...TESTIMONIALS, ...TESTIMONIALS];
  return (
    <div className="relative overflow-hidden py-2 [mask-image:linear-gradient(to_right,transparent,black_12%,black_88%,transparent)]">
      <motion.div
        className="flex w-max gap-4"
        animate={reduce ? undefined : { x: ["0%", "-50%"] }}
        transition={{ duration: 45, repeat: Infinity, ease: "linear" }}
      >
        {row.map((t, i) => (
          <span
            key={`${t.name}-${i}`}
            aria-hidden={i >= TESTIMONIALS.length}
            className="flex shrink-0 items-center gap-2 rounded-full border border-primary-foreground/15 bg-primary-foreground/10 px-5 py-2.5 text-sm text-primary-foreground/85 backdrop-blur"
          >
            <Sparkles className="size-3.5 text-accent" aria-hidden="true" />
            {t.highlight}
            <span className="text-primary-foreground/75">{`· ${t.name.split(" ")[0]}`}</span>
          </span>
        ))}
      </motion.div>
    </div>
  );
}

export default function Testimonials() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const next = () => setActive((a) => (a + 1) % TESTIMONIALS.length);

  return (
    <section aria-labelledby="testimonials-title" className="brand-surface relative isolate overflow-hidden bg-primary py-16 text-primary-foreground sm:py-24">
      {/* Soft glowing orbs for depth */}
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_15%_20%,oklch(0.82_0.16_150/0.28),transparent_40%),radial-gradient(circle_at_85%_75%,oklch(0.6_0.15_330/0.35),transparent_45%),radial-gradient(circle_at_50%_50%,oklch(0.45_0.18_305/0.6),transparent_70%)]" />
      <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(oklch(1_0_0/0.08)_1px,transparent_1px)] [background-size:22px_22px]" />

      <div className="mx-auto max-w-6xl space-y-12 px-4">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className="mx-auto max-w-2xl space-y-3 text-center"
        >
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Student stories</p>
          <h2 id="testimonials-title" className="text-balance text-3xl font-semibold sm:text-5xl">In their own words</h2>
          <p className="text-primary-foreground/75">Tap a bubble to hear from students discovering their God-given purpose.</p>
        </motion.div>

        <div
          className="relative flex flex-col gap-10 lg:min-h-[520px] lg:justify-center"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          <FeaturedStory t={TESTIMONIALS[active]!} index={active} paused={paused} onDone={next} />
          <div className="flex flex-wrap items-start justify-center gap-x-6 gap-y-4 pt-4 lg:contents">
            {TESTIMONIALS.map((t, i) => (
              <StoryBubble key={t.name} t={t} i={i} active={i === active} onSelect={() => setActive(i)} />
            ))}
          </div>
        </div>

        <QuoteRiver />
      </div>
    </section>
  );
}
