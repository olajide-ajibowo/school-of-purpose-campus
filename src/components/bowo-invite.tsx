import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowUp, Sparkles } from "lucide-react";

const EXAMPLES = ["What is my purpose?", "I feel stuck in life. Where do I start?", "How do I know my calling?"];

// Home page: BOWO up front. The question carries into BOWO (after a free sign-in) and is answered there.
export default function BowoInvite() {
  const [q, setQ] = useState("");
  const navigate = useNavigate();
  const go = (text: string) => text.trim() && navigate(`/bowo?q=${encodeURIComponent(text.trim())}`);

  return (
    <section className="brand-surface relative isolate overflow-hidden bg-primary py-16 text-primary-foreground sm:py-20">
      <div className="absolute -right-40 -top-40 -z-10 size-[28rem] rounded-full bg-accent/25 blur-3xl" aria-hidden="true" />
      <div className="mx-auto flex max-w-3xl flex-col items-center gap-6 px-4 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-white/15 ring-2 ring-accent/60"><Sparkles className="size-6" /></span>
        <h2 className="text-balance text-3xl font-semibold sm:text-4xl">Meet BOWO, your purpose companion</h2>
        <p className="max-w-xl text-primary-foreground/80">Big questions about your life? BOWO is awake at 2am too. Ask it anything about who you are and what you were born to do.</p>
        <form onSubmit={(e) => { e.preventDefault(); go(q); }} className="flex w-full max-w-xl items-center gap-2 rounded-full bg-white p-1.5 pl-5 shadow-xl">
          <label htmlFor="bowo-q" className="sr-only">Ask BOWO a question</label>
          <input id="bowo-q" value={q} onChange={(e) => setQ(e.target.value)} placeholder="What is on your heart today?" className="min-w-0 flex-1 bg-transparent py-2 text-base text-zinc-900 outline-none placeholder:text-zinc-500" />
          <button type="submit" aria-label="Ask BOWO" className="flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#4a1d6e] text-white hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
            <ArrowUp className="size-5" />
          </button>
        </form>
        <div className="flex flex-wrap justify-center gap-2">
          {EXAMPLES.map((e) => (
            <button key={e} type="button" onClick={() => go(e)} className="cursor-pointer rounded-full border border-white/25 bg-white/10 px-3.5 py-1.5 text-sm hover:bg-white/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent">
              {e}
            </button>
          ))}
        </div>
        <p className="text-xs text-primary-foreground/65">Free with your School of Purpose account.</p>
      </div>
    </section>
  );
}
