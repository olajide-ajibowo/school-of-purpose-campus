import { useState } from "react";
import { ArrowDown, ArrowRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { ROLES, type Role } from "./_lib/roles.ts";
import ApplicationFlow from "./_components/application-flow.tsx";

// Each role gets its own ground, so the three callings read as three different rooms.
const TONE: Record<Role["id"], { band: string; icon: string; muted: string; button: string }> = {
  community: {
    band: "bg-accent text-accent-foreground",
    icon: "bg-accent-foreground text-accent",
    muted: "text-accent-foreground/75",
    button: "bg-accent-foreground text-accent hover:bg-accent-foreground/90",
  },
  media: {
    band: "bg-background text-foreground",
    icon: "bg-primary text-primary-foreground",
    muted: "text-muted-foreground",
    button: "bg-primary text-primary-foreground hover:bg-primary/90",
  },
  chapel: {
    band: "bg-sidebar text-sidebar-foreground",
    icon: "bg-accent text-accent-foreground",
    muted: "text-sidebar-foreground/70",
    button: "bg-accent text-accent-foreground hover:bg-accent/90",
  },
};

export default function VacanciesPage() {
  const [applying, setApplying] = useState<Role | null>(null);
  const [answered, setAnswered] = useState(false);

  const answer = () => {
    setAnswered(true);
    window.setTimeout(() => document.getElementById("roles")?.scrollIntoView({ behavior: "smooth" }), 700);
  };

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-sidebar text-sidebar-foreground">
        <div aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-2/3 bg-[radial-gradient(ellipse_at_bottom,var(--accent)_0%,transparent_65%)] opacity-25" />
        <div className="mx-auto flex min-h-[78svh] max-w-5xl flex-col justify-center px-4 py-20">
          <p className="text-sm tracking-wide text-sidebar-foreground/60">Isaiah 6:8</p>
          <h1 className="mt-5 font-serif text-[clamp(3rem,10vw,7.5rem)] font-semibold leading-[0.95] tracking-tight">
            Whom shall<br />I send?
          </h1>
          <p className="mt-8 max-w-lg text-lg text-sidebar-foreground/80 sm:text-xl">
            Three places on campus are waiting for someone to answer. Skilled, Spirit-led, serving from wherever you are.
          </p>

          <div className="mt-10 min-h-20">
            {answered ? (
              <p className="animate-in fade-in slide-in-from-bottom-3 font-serif text-4xl italic text-accent duration-700 sm:text-5xl">
                Here am I. Send me.
              </p>
            ) : (
              <button
                type="button"
                onClick={answer}
                className="group inline-flex items-center gap-3 rounded-full border-2 border-accent px-7 py-4 font-serif text-xl italic text-accent transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/40"
              >
                Here am I. Send me.
                <ArrowDown className="size-5 transition-transform group-hover:translate-y-1" />
              </button>
            )}
          </div>
        </div>
      </section>

      <div id="roles" className="scroll-mt-16">
        {ROLES.map((r) => {
          const t = TONE[r.id];
          return (
            <section key={r.id} className={cn("border-b", t.band)}>
              <div className="mx-auto grid max-w-5xl gap-10 px-4 py-16 sm:py-20 md:grid-cols-[1.3fr_1fr] md:items-end">
                <div>
                  <div className={cn("grid size-14 place-items-center rounded-2xl", t.icon)}><r.icon className="size-7" /></div>
                  <h2 className="mt-8 font-serif text-4xl font-semibold leading-tight text-balance sm:text-5xl">{r.tagline}</h2>
                  <p className={cn("mt-4 text-lg", t.muted)}>{r.title}</p>
                </div>
                <div className="space-y-6">
                  <ul className="space-y-3">
                    {r.duties.map((d) => (
                      <li key={d} className="flex gap-3"><span aria-hidden className="mt-2.5 h-px w-4 shrink-0 bg-current opacity-60" />{d}</li>
                    ))}
                  </ul>
                  <p className={cn("flex items-center gap-2 text-sm", t.muted)}><Clock className="size-4" />{r.hours}</p>
                  <button
                    type="button"
                    onClick={() => setApplying(r)}
                    className={cn("inline-flex items-center gap-2 rounded-full px-6 py-3.5 font-medium transition-colors focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40", t.button)}
                  >
                    Answer this call<ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            </section>
          );
        })}
      </div>

      <section className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="font-serif text-2xl font-semibold">Before you answer</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-3">
          <div>
            <h3 className="font-semibold">It's volunteer service</h3>
            <p className="mt-2 text-muted-foreground">There is no salary. There is real responsibility, and we look for real skill.</p>
          </div>
          <div>
            <h3 className="font-semibold">For one full cohort</h3>
            <p className="mt-2 text-muted-foreground">We ask for about three months. After that, we decide together whether to continue.</p>
          </div>
          <div>
            <h3 className="font-semibold">Open to everyone who'll attend</h3>
            <p className="mt-2 text-muted-foreground">Ex-students, current students and newcomers. Newcomers enrol and attend the School.</p>
          </div>
        </div>
        <p className="mt-10 text-sm text-muted-foreground">The application takes about 8 to 10 minutes, one question at a time. Your answers save as you go.</p>
      </section>

      {applying && <ApplicationFlow role={applying} onClose={() => setApplying(null)} />}
    </div>
  );
}
