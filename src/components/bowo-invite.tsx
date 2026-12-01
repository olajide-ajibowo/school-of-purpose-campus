import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUp } from "lucide-react";
import BowoOrb from "@/pages/bowo/_components/bowo-orb.tsx";

const EXAMPLES = ["What is my purpose?", "I feel stuck in life", "How do I know my calling?"];

// Home page: BOWO up front. The question carries into BOWO (after a free sign-in) and is answered there.
export default function BowoInvite() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const go = (text: string) => text.trim() && navigate(`/bowo?q=${encodeURIComponent(text.trim())}`);

  return (
    <section className="bg-background px-4 py-14 sm:py-20">
      <div className="brand-surface relative isolate mx-auto grid max-w-6xl items-center gap-10 overflow-hidden rounded-[2rem] bg-[linear-gradient(150deg,var(--sidebar),var(--primary)_60%,oklch(0.32_0.14_330))] px-6 py-10 text-white shadow-[0_30px_70px_-30px_rgb(60_15_90/0.6)] sm:px-12 sm:py-14 lg:grid-cols-[1.1fr_1fr]">
        <div aria-hidden className="absolute -right-24 -top-24 -z-10 size-96 rounded-full bg-accent/20 blur-3xl" />

        <div className="space-y-6">
          <div className="flex items-center gap-3">
            <BowoOrb size="md" />
            <span className="text-sm font-semibold text-white/85">BOWO AI · free for every student</span>
          </div>
          <div className="space-y-3">
            <h2 className="text-balance font-serif text-4xl font-semibold leading-tight sm:text-5xl">Ask the question you have been carrying.</h2>
            <p className="max-w-lg text-lg text-white/80">BOWO is the school's purpose companion. It listens, asks the right questions back, and helps you see what you were born to do. Day or night.</p>
          </div>
          <form onSubmit={(e) => { e.preventDefault(); go(q); }} className="flex max-w-lg items-center gap-2 rounded-2xl bg-white p-2 pl-4 shadow-lg">
            <label htmlFor="bowo-q" className="sr-only">Ask BOWO a question</label>
            <input id="bowo-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What is on your heart today?" className="min-w-0 flex-1 bg-white py-2 text-base text-zinc-900 outline-none placeholder:text-zinc-500" />
            <button type="submit" aria-label="Ask BOWO" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-xl bg-[#3fd17c] text-[#1d0b2e] hover:brightness-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3fd17c] focus-visible:ring-offset-2">
              <ArrowUp className="size-5" />
            </button>
          </form>
          <div className="flex flex-wrap gap-2">
            {EXAMPLES.map((e) => (
              <button key={e} type="button" onClick={() => go(e)} className="cursor-pointer rounded-full border border-white/20 bg-white/10 px-3.5 py-1.5 text-sm text-white hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                {e}
              </button>
            ))}
          </div>
        </div>

        {/* A sample of what a conversation looks like. */}
        <div aria-hidden className="hidden rounded-3xl bg-white/95 p-5 text-zinc-900 shadow-2xl lg:block">
          <div className="mb-4 flex items-center gap-2 border-b border-zinc-200 pb-3">
            <BowoOrb size="sm" />
            <span className="text-sm font-semibold">BOWO</span>
            <span className="ml-auto flex items-center gap-1.5 text-xs text-zinc-500"><span className="size-2 rounded-full bg-[#3fd17c]" /> Online now</span>
          </div>
          <div className="space-y-3 text-[15px] leading-relaxed">
            <p className="ml-auto max-w-[85%] rounded-2xl rounded-br-md bg-[#4a1d6e] px-4 py-2.5 text-white">I'm 27 and I still don't know what I'm supposed to do with my life.</p>
            <p className="max-w-[90%] rounded-2xl rounded-bl-md bg-zinc-100 px-4 py-2.5">That restlessness is worth listening to. It often means something in you is ready to be found.</p>
            <p className="max-w-[90%] rounded-2xl rounded-bl-md bg-zinc-100 px-4 py-2.5">Let's start here: what problem in the world bothers you more than it seems to bother other people?</p>
          </div>
        </div>
      </div>
    </section>
  );
}
