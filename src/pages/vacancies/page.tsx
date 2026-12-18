import { useRef, useState } from "react";
import { ArrowRight, Clock } from "lucide-react";
import { cn } from "@/lib/utils.ts";
import { ROLES, type Role } from "./_lib/roles.ts";
import ApplicationFlow from "./_components/application-flow.tsx";
import SeatHall, { seatLabel } from "./_components/seat-hall.tsx";

export default function VacanciesPage() {
  const [picked, setPicked] = useState<Role | null>(null);
  const [applying, setApplying] = useState<Role | null>(null);
  const panel = useRef<HTMLDivElement>(null);

  const pick = (r: Role) => {
    setPicked(r);
    window.setTimeout(() => panel.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }), 50);
  };

  return (
    <div>
      <section className="relative isolate overflow-hidden bg-sidebar text-sidebar-foreground">
        <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-1/2 bg-[radial-gradient(ellipse_at_top,var(--accent)_0%,transparent_60%)] opacity-15" />
        <div className="mx-auto max-w-5xl px-4 pb-16 pt-16 text-center sm:pt-24">
          <h1 className="font-serif text-[clamp(2.75rem,8vw,6rem)] font-semibold leading-[0.98] tracking-tight">
            Your gift has<br />a seat here.
          </h1>
          <p className="mx-auto mt-6 max-w-md text-lg text-sidebar-foreground/75">
            Three seats on campus are still empty. Find the one with your name on it.
          </p>

          <div className="mt-14 sm:mt-20">
            <SeatHall selected={picked?.id ?? null} onPick={pick} />
          </div>

          <p className="mt-12 text-sm font-medium text-accent">3 open seats</p>
          <div className="mx-auto mt-4 grid max-w-4xl gap-3 sm:grid-cols-3">
            {ROLES.map((r) => {
              const on = picked?.id === r.id;
              return (
                <button
                  key={r.id}
                  type="button"
                  onClick={() => pick(r)}
                  aria-pressed={on}
                  className={cn(
                    "group relative flex overflow-hidden rounded-2xl text-left transition-all hover:-translate-y-1 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/50",
                    on ? "bg-accent text-accent-foreground shadow-[0_0_40px_-8px_var(--accent)]" : "bg-sidebar-foreground/[0.07] hover:bg-sidebar-foreground/[0.12]",
                  )}
                >
                  <span className={cn("grid w-16 shrink-0 place-items-center border-r-2 border-dashed", on ? "border-accent-foreground/25" : "border-sidebar-foreground/20")}>
                    <r.icon className={cn("size-6", on ? "" : "text-accent")} />
                  </span>
                  <span className="flex min-w-0 flex-1 flex-col gap-1 p-4">
                    <span className={cn("text-xs", on ? "text-accent-foreground/70" : "text-sidebar-foreground/60")}>{seatLabel(r.id)}</span>
                    <span className="font-serif text-lg font-semibold leading-tight">{r.title}</span>
                    <span className={cn("mt-1 inline-flex items-center gap-1 text-sm font-medium", on ? "" : "text-accent")}>
                      {on ? "Selected" : "See this role"}<ArrowRight className="size-3.5 transition-transform group-hover:translate-x-1" />
                    </span>
                  </span>
                  <span aria-hidden className="absolute -left-2 top-1/2 size-4 -translate-y-1/2 rounded-full bg-sidebar" />
                  <span aria-hidden className="absolute -right-2 top-1/2 size-4 -translate-y-1/2 rounded-full bg-sidebar" />
                </button>
              );
            })}
          </div>

          <div ref={panel} className="scroll-mb-6">
            {picked && (
              <div key={picked.id} className="mx-auto mt-10 max-w-2xl animate-in fade-in slide-in-from-bottom-4 rounded-3xl bg-background p-6 text-left text-foreground shadow-2xl duration-500 sm:p-10">
                <div className="flex items-center gap-3">
                  <div className="grid size-11 place-items-center rounded-xl bg-primary text-primary-foreground"><picked.icon className="size-5" /></div>
                  <p className="text-sm font-medium text-primary">{picked.title}</p>
                </div>
                <h2 className="mt-5 font-serif text-3xl font-semibold leading-tight sm:text-4xl">{picked.tagline}</h2>
                <ul className="mt-6 space-y-2.5">
                  {picked.duties.map((d) => (
                    <li key={d} className="flex gap-3"><span aria-hidden className="mt-2.5 h-px w-4 shrink-0 bg-primary" />{d}</li>
                  ))}
                </ul>
                <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-t pt-6">
                  <p className="flex items-center gap-2 text-sm text-muted-foreground"><Clock className="size-4" />{picked.hours}</p>
                  <button
                    type="button"
                    onClick={() => setApplying(picked)}
                    className="inline-flex items-center gap-2 rounded-full bg-primary px-7 py-3.5 font-serif text-lg italic text-primary-foreground transition-colors hover:bg-primary/90 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40"
                  >
                    Take my seat.<ArrowRight className="size-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16">
        <h2 className="font-serif text-2xl font-semibold">Before you sit down</h2>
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
