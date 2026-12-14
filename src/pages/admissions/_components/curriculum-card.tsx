import { CalendarRange, Download } from "lucide-react";

const PDF = "/docs/purpose-programme-curriculum-2027.pdf";

// The January 2027 Purpose Programme curriculum: modules, dates, tutors and grading.
export default function CurriculumCard() {
  return (
    <section className="flex flex-wrap items-center gap-4 rounded-2xl border bg-card p-5 shadow-sm">
      <CalendarRange className="size-8 shrink-0 text-primary" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold">Purpose Programme curriculum, January 2027</p>
        <p className="text-sm text-muted-foreground">10 modules from 22 January to 24 April, Fridays and Saturdays at 7pm WAT, with tutors, readings and how you are graded.</p>
      </div>
      <a href={PDF} download className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">
        <Download className="size-4" /> Download the curriculum
      </a>
    </section>
  );
}
