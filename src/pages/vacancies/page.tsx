import { useState } from "react";
import { ArrowRight, Clock } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { ROLES, type Role } from "./_lib/roles.ts";
import ApplicationFlow from "./_components/application-flow.tsx";

export default function VacanciesPage() {
  const [applying, setApplying] = useState<Role | null>(null);

  return (
    <div>
      <section className="relative overflow-hidden bg-sidebar text-sidebar-foreground">
        <div aria-hidden className="pointer-events-none absolute -right-24 -top-24 size-96 rounded-full bg-accent/20 blur-3xl" />
        <div className="relative mx-auto max-w-5xl px-4 py-16 sm:py-24">
          <p className="font-serif text-lg italic text-accent">“Here am I; send me.” Isaiah 6:8</p>
          <h1 className="mt-4 max-w-3xl font-serif text-5xl font-semibold leading-[1.05] sm:text-7xl">Raise your hand.</h1>
          <p className="mt-6 max-w-xl text-lg text-sidebar-foreground/80">
            The School of Purpose is looking for skilled, Spirit-led people to help run the campus. These are volunteer roles, done from wherever you are.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-14">
        <h2 className="font-serif text-3xl font-semibold">Open roles</h2>
        <p className="mt-2 text-muted-foreground">Choose the one that sounds like you. The application takes about 8 to 10 minutes, and your answers save as you go.</p>

        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {ROLES.map((r) => (
            <article key={r.id} className="group flex flex-col rounded-3xl border bg-card p-6 transition-shadow hover:shadow-lg">
              <div className="grid size-12 place-items-center rounded-2xl bg-primary text-primary-foreground">
                <r.icon className="size-6" />
              </div>
              <h3 className="mt-5 font-serif text-xl font-semibold leading-snug">{r.title}</h3>
              <p className="mt-1 text-primary">{r.tagline}</p>
              <ul className="mt-4 flex-1 space-y-2 text-sm text-muted-foreground">
                {r.duties.map((d) => (
                  <li key={d} className="flex gap-2"><span aria-hidden className="mt-2 size-1.5 shrink-0 rounded-full bg-accent" />{d}</li>
                ))}
              </ul>
              <p className="mt-5 flex items-center gap-2 text-sm"><Clock className="size-4 text-primary" />{r.hours}</p>
              <Button className="mt-5 w-full rounded-full" onClick={() => setApplying(r)}>
                Apply for this role<ArrowRight className="size-4" />
              </Button>
            </article>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 pb-20">
        <div className="grid gap-6 rounded-3xl bg-accent/15 p-6 sm:p-10 md:grid-cols-3">
          <div>
            <h3 className="font-serif text-lg font-semibold">Volunteer and unpaid</h3>
            <p className="mt-2 text-sm text-muted-foreground">These roles are service to purpose. There is no salary, but there is real responsibility, and we look for real skill.</p>
          </div>
          <div>
            <h3 className="font-serif text-lg font-semibold">One full cohort</h3>
            <p className="mt-2 text-sm text-muted-foreground">We ask for at least one cohort, about three months. After that, we decide together whether to continue.</p>
          </div>
          <div>
            <h3 className="font-serif text-lg font-semibold">Who can apply</h3>
            <p className="mt-2 text-sm text-muted-foreground">Ex-students, current students and newcomers. If you're not yet a student, you'll need to enrol and attend the School.</p>
          </div>
        </div>
      </section>

      {applying && <ApplicationFlow role={applying} onClose={() => setApplying(null)} />}
    </div>
  );
}
