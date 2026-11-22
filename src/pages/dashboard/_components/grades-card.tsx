import { useQuery } from "convex/react";
import { GraduationCap } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { levelName } from "@/lib/levels.ts";
import Panel from "./panel.tsx";

const fmt = (n: number | null) => (n === null ? "-" : n.toFixed(2));

// A short grade summary; the full breakdown lives on the Results page.
export default function GradesCard() {
  const g = useQuery(api.grades.student.myGrades, {});
  if (g === undefined) return <Skeleton className="h-40 w-full rounded-2xl" />;

  const action = { label: "All results", to: "/results" };
  if (g === null || g.courses.length === 0) {
    return (
      <Panel title="My grades" icon={GraduationCap} action={action}>
        <p className="text-sm text-muted-foreground">Your grades appear here once you have exam or assessment results.</p>
      </Panel>
    );
  }
  const graded = g.courses.filter((c) => c.total !== null).length;
  if (graded === 0) {
    return (
      <Panel title="My grades" icon={GraduationCap} action={action}>
        <p className="text-sm text-muted-foreground">Your first grade shows here after your first marked exam or assignment.</p>
      </Panel>
    );
  }
  return (
    <Panel title="My grades" icon={GraduationCap} action={action}>
      <div className="flex items-end gap-2">
        <p className="font-serif text-4xl font-semibold leading-none">{fmt(g.cgpa)}</p>
        <p className="pb-0.5 text-sm text-muted-foreground">/ 4.00 overall</p>
      </div>
      <p className="mt-1 text-xs text-muted-foreground">{graded} of {g.courses.length} courses graded</p>
      <div className="mt-4 grid grid-cols-4 gap-2">
        {g.levels.map((l) => (
          <div key={l.level} className="rounded-lg bg-muted/60 px-2 py-2 text-center">
            <p className="truncate text-[11px] text-muted-foreground">{levelName(l.level)}</p>
            <p className="text-sm font-semibold">{fmt(l.gpa)}</p>
          </div>
        ))}
      </div>
    </Panel>
  );
}
