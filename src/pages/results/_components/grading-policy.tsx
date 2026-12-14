import { PASS_MARK, WEIGHTS } from "@/convex/grades/scale.ts";
import { MIN_ATTENDANCE } from "@/convex/progress/standing.ts";
import { PROOFS } from "@/convex/lib/journey.ts";

const PARTS: { key: keyof typeof WEIGHTS; label: string; what: string }[] = [
  { key: "exams", label: "Exams", what: "Phase exams and the final examination" },
  { key: "assessments", label: "Class work and assignments", what: "Work set during or after each class" },
  { key: "attendance", label: "Attendance", what: "Live classes on Fridays and Saturdays" },
  { key: "participation", label: "Participation", what: "Taking part in class, your Tribe and Purpose Square" },
];

const GRADES = [
  ["A", "90–100%"],
  ["B", "80–89%"],
  ["C", "70–79%"],
  ["D", "60–69%"],
  ["F", "below 60%"],
] as const;

// How students are graded, from the same numbers the campus uses to grade them.
export default function GradingPolicy() {
  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
      <div>
        <h2 className="text-xl font-semibold">How you are graded</h2>
        <p className="text-sm text-muted-foreground">The pass mark is {PASS_MARK}%. Aim to attend at least {MIN_ATTENDANCE}% of live classes.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {PARTS.map((p) => (
          <div key={p.key} className="flex items-start gap-3 rounded-xl bg-muted/60 p-3">
            <span className="w-12 shrink-0 text-2xl font-bold text-primary">{WEIGHTS[p.key]}%</span>
            <div>
              <p className="font-medium">{p.label}</p>
              <p className="text-sm text-muted-foreground">{p.what}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="flex flex-wrap gap-2 text-sm">
        {GRADES.map(([letter, range]) => (
          <span key={letter} className="rounded-full border px-3 py-1"><b>{letter}</b> {range}</span>
        ))}
      </div>
      <div className="text-sm">
        <p className="font-medium">To earn your certificate</p>
        <p className="text-muted-foreground">
          Complete every lesson, pass every assessment and the final examination, and defend your Prophetic Blueprint. At the defence the panel checks that your purpose is: {PROOFS.map((p) => p.toLowerCase()).join(", ")}.
        </p>
      </div>
    </section>
  );
}
