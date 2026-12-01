import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence, useReducedMotion } from "motion/react";
import { ArrowUp, Sparkles } from "lucide-react";
import BowoOrb from "@/pages/bowo/_components/bowo-orb.tsx";

// Conversations that play by themselves, so visitors see BOWO talking before they type.
const SCRIPTS: { ask: string; reply: string }[] = [
  {
    ask: "I'm 27 and I still don't know what I'm supposed to do with my life.",
    reply: "That restlessness is worth listening to. It often means something in you is ready to be found. Let's start here: what problem in the world bothers you more than it seems to bother other people?",
  },
  {
    ask: "How do I know if what I'm doing is my calling or just a job?",
    reply: "A job pays you for your time. A calling uses your time to solve something you were made for. When you lose track of hours doing it and people keep coming back to you for it, pay attention. What is that thing for you?",
  },
  {
    ask: "I feel stuck. Everyone around me seems to be moving forward.",
    reply: "Stuck is not the same as finished. Seasons of waiting often prepare you for what comes next. Tell me one thing you used to dream about that you quietly gave up on.",
  },
];
const SUGGESTIONS = ["What is my purpose?", "I feel stuck in life", "How do I know my calling?", "What am I good at?"];

type Phase = "asking" | "thinking" | "replying" | "done";

function useConversation(still: boolean) {
  const [i, setI] = useState(0);
  const [phase, setPhase] = useState<Phase>(still ? "done" : "asking");
  const [words, setWords] = useState(still ? SCRIPTS[0].reply.split(" ").length : 0);
  useEffect(() => {
    if (still) return;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const total = SCRIPTS[i].reply.split(" ").length;
    setPhase("asking");
    setWords(0);
    timers.push(setTimeout(() => setPhase("thinking"), 1100));
    timers.push(setTimeout(() => setPhase("replying"), 2600));
    for (let w = 1; w <= total; w++) timers.push(setTimeout(() => setWords(w), 2600 + w * 70));
    timers.push(setTimeout(() => setPhase("done"), 2600 + total * 70));
    timers.push(setTimeout(() => setI((n) => (n + 1) % SCRIPTS.length), 2600 + total * 70 + 4500));
    return () => timers.forEach(clearTimeout);
  }, [i, still]);
  return { script: SCRIPTS[i], phase, words, index: i };
}

// Home page: BOWO up front. The question carries into BOWO (after a free sign-in) and is answered there.
export default function BowoInvite() {
  const still = !!useReducedMotion();
  const navigate = useNavigate();
  const [q, setQ] = useState("");
  const { script, phase, words, index } = useConversation(still);
  const go = (text: string) => text.trim() && navigate(`/bowo?q=${encodeURIComponent(text.trim())}`);
  const reply = script.reply.split(" ").slice(0, words).join(" ");

  return (
    <section className="relative isolate overflow-hidden bg-[#12061f] px-4 py-20 text-white sm:py-28">
      {/* Aurora glow behind the chat */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <motion.div
          className="absolute left-1/2 top-1/3 size-[42rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#6b2fa3] opacity-50 blur-[120px]"
          animate={still ? undefined : { scale: [1, 1.12, 1], opacity: [0.45, 0.6, 0.45] }}
          transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        />
        <motion.div
          className="absolute bottom-0 right-[10%] size-[26rem] rounded-full bg-[#2fbf6b] opacity-25 blur-[120px]"
          animate={still ? undefined : { x: [0, -60, 0] }}
          transition={{ duration: 14, repeat: Infinity, ease: "easeInOut" }}
        />
        <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.07)_1px,transparent_1px)] [background-size:22px_22px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
      </div>

      <div className="mx-auto flex max-w-3xl flex-col items-center text-center">
        <BowoOrb size="lg" thinking={phase === "thinking"} />
        <p className="mt-6 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-xs font-medium text-white/80">
          <Sparkles className="size-3.5 text-[#5ee39a]" /> BOWO AI · your purpose companion
        </p>
        <h2 className="mt-4 text-balance font-serif text-4xl font-semibold leading-[1.08] text-white sm:text-6xl">
          Start the conversation about{" "}
          <span className="bg-gradient-to-r from-[#c9a2f0] to-[#5ee39a] bg-clip-text text-transparent">why you're here.</span>
        </h2>
        <p className="mt-4 max-w-xl text-lg text-white/70">BOWO listens, asks the right questions back, and helps you see what you were born to do. Awake at 2am, whenever you are.</p>
      </div>

      {/* The chat window */}
      <div className="relative mx-auto mt-12 max-w-2xl">
        <div aria-hidden className="absolute -inset-px -z-10 rounded-[1.75rem] bg-gradient-to-b from-[#c9a2f0]/60 via-white/10 to-[#5ee39a]/50" />
        <div className="rounded-[1.75rem] bg-[#1c0d2e]/95 shadow-[0_40px_120px_-30px_rgb(107_47_163/0.7)] backdrop-blur-xl">
          <div className="flex items-center gap-3 border-b border-white/10 px-5 py-3.5">
            <BowoOrb size="sm" thinking={phase === "thinking"} />
            <div className="text-left">
              <p className="text-sm font-semibold text-white">BOWO</p>
              <p className="text-xs text-white/50">{phase === "thinking" ? "thinking…" : phase === "replying" ? "typing…" : "online"}</p>
            </div>
            <span className="ml-auto size-2 rounded-full bg-[#5ee39a] shadow-[0_0_10px_#5ee39a]" />
          </div>

          <div aria-hidden className="flex min-h-[18rem] flex-col justify-end gap-3 px-5 py-6 text-left text-[15px] leading-relaxed sm:min-h-[15rem]">
            <AnimatePresence mode="popLayout">
              <motion.p
                key={`ask-${index}`}
                initial={{ opacity: 0, y: 12, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.35 }}
                className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-gradient-to-br from-[#7b3fb8] to-[#5a2390] px-4 py-2.5 text-white shadow-lg"
              >
                {script.ask}
              </motion.p>
              {phase === "thinking" && (
                <motion.div key={`think-${index}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                  className="flex w-fit items-center gap-1.5 rounded-2xl rounded-bl-md bg-white/10 px-4 py-3.5">
                  {[0, 1, 2].map((d) => (
                    <motion.span key={d} className="size-2 rounded-full bg-[#c9a2f0]" animate={{ y: [0, -5, 0], opacity: [0.4, 1, 0.4] }} transition={{ duration: 0.9, repeat: Infinity, delay: d * 0.15 }} />
                  ))}
                </motion.div>
              )}
              {(phase === "replying" || phase === "done") && (
                <motion.p key={`reply-${index}`} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }}
                  className="max-w-[90%] rounded-2xl rounded-bl-md border border-white/10 bg-white/[0.07] px-4 py-2.5 text-white/90">
                  {reply}
                  {phase === "replying" && <span className="ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 animate-pulse bg-[#5ee39a]" />}
                </motion.p>
              )}
            </AnimatePresence>
          </div>

          <form onSubmit={(e) => { e.preventDefault(); go(q); }} className="border-t border-white/10 p-3">
            <div className="flex items-end gap-2 rounded-2xl border border-white/15 bg-white/[0.06] p-2 pl-4 transition-colors focus-within:border-[#5ee39a]/70 focus-within:bg-white/[0.09]">
              <label htmlFor="bowo-q" className="sr-only">Ask BOWO a question</label>
              <textarea
                id="bowo-q"
                rows={1}
                value={q}
                onChange={(e) => setQ(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); go(q); } }}
                placeholder="Ask BOWO anything about your life…"
                className="max-h-32 min-w-0 flex-1 resize-none bg-transparent py-2 text-base text-white outline-none placeholder:text-white/45"
              />
              <button type="submit" aria-label="Send to BOWO" disabled={!q.trim()}
                className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#5ee39a] text-[#12061f] transition hover:brightness-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5ee39a] disabled:cursor-default disabled:bg-white/15 disabled:text-white/50">
                <ArrowUp className="size-5" />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2 px-1">
              {SUGGESTIONS.map((s) => (
                <button key={s} type="button" onClick={() => go(s)}
                  className="cursor-pointer rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs text-white/80 transition hover:border-[#5ee39a]/60 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5ee39a]">
                  {s}
                </button>
              ))}
            </div>
          </form>
        </div>
        <p className="mt-4 text-center text-xs text-white/45">Free with your School of Purpose account. Your conversations are private.</p>
      </div>
    </section>
  );
}
