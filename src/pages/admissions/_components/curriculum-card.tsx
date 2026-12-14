import { CalendarRange, Download } from "lucide-react";

const PDF = "/docs/purpose-programme-curriculum-2027.pdf";

// The January 2027 Purpose Programme curriculum: modules, dates, tutors and grading.
export default function CurriculumCard() {
  return (
    <section className="flex flex-col gap-4 rounded-2xl border bg-card p-5 shadow-sm sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
      <CalendarRange className="mt-0.5 size-7 shrink-0 text-primary" />
      <div className="min-w-0">
        <p className="font-semibold">Purpose Programme curriculum, January 2027</p>
        <p className="text-sm text-muted-foreground">10 modules from 22 January to 24 April, Fridays and Saturdays at 7pm WAT, with tutors, readings and how you are graded.</p>
      </div>
      </div>
      <a href={PDF} download className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">
        <Download className="size-4" /> Download the curriculum
      </a>
    </section>
  );
}
