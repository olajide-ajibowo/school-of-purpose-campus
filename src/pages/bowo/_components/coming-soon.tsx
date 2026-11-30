import { Link } from "react-router-dom";
import { Library, Map } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import BowoOrb from "./bowo-orb.tsx";

// Shown until the School switches BOWO AI on.
export default function BowoComingSoon() {
  return (
    <section className="brand-surface relative isolate mx-auto max-w-4xl overflow-hidden rounded-[2rem] bg-[linear-gradient(160deg,var(--sidebar),var(--primary)_60%,oklch(0.32_0.14_330))] px-5 py-12 text-center text-sidebar-foreground shadow-xl sm:px-10 sm:py-16">
      <div aria-hidden className="absolute -right-24 -top-24 -z-10 size-80 rounded-full bg-accent/20 blur-3xl" />
      <div className="mx-auto flex max-w-xl flex-col items-center gap-5">
        <BowoOrb size="lg" />
        <span className="rounded-full bg-white/15 px-3 py-1 text-sm font-semibold">Coming soon</span>
        <h1 className="text-balance font-serif text-4xl font-semibold tracking-tight sm:text-5xl">BOWO AI is almost here</h1>
        <p className="text-balance text-lg text-sidebar-foreground/85">
          BOWO is a companion that asks good questions to help you see your purpose more clearly. We are getting it ready, and we will let you know as soon as you can start talking with it.
        </p>
        <p className="text-sm text-sidebar-foreground/75">Meanwhile, keep going with your lessons and your Prophetic Blueprint.</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Button asChild size="lg" className="bg-white text-[oklch(0.3_0.12_305)] hover:bg-white/90"><Link to="/blueprint"><Map className="size-4" /> Work on my Blueprint</Link></Button>
          <Button asChild size="lg" variant="ghost" className="text-sidebar-foreground hover:bg-white/10 hover:text-sidebar-foreground"><Link to="/library"><Library className="size-4" /> Open the Library</Link></Button>
        </div>
      </div>
    </section>
  );
}
