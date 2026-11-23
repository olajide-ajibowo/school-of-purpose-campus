import { useMutation, useQuery } from "convex/react";
import RepeatClasses from "@/components/repeat-classes.tsx";
import type { FunctionReturnType } from "convex/server";
import { Award, Lock, Printer } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useAction } from "@/hooks/use-action.ts";
import GradeBreakdown from "./_components/grade-breakdown.tsx";
import { fmtDate } from "@/lib/dates.ts";

type Enrolments = FunctionReturnType<typeof api.academics.enrolment.myEnrolments>;
type ProgrammeRow = { programmeId: Id<"programmes">; title: string; doneLessons: number; totalLessons: number };

// A student in two cohorts of the same programme sees it once. Archived or empty programmes are hidden.
function programmeRows(enrolments: Enrolments): ProgrammeRow[] {
  const rows = new Map<Id<"programmes">, ProgrammeRow>();
  for (const e of enrolments) {
    if (!e.programme || e.programme.archived || e.totalLessons === 0) continue;
    if (e.enrolment.status === "withdrawn") continue;
    const prev = rows.get(e.enrolment.programmeId);
    if (!prev || e.doneLessons > prev.doneLessons) {
      rows.set(e.enrolment.programmeId, { programmeId: e.enrolment.programmeId, title: e.programme.title, doneLessons: e.doneLessons, totalLessons: e.totalLessons });
    }
  }
  return [...rows.values()];
}

function ClaimButton({ programmeId }: { programmeId: Id<"programmes"> }) {
  const claim = useMutation(api.certificates.claim);
  const { run, pending } = useAction(() => claim({ programmeId }), "Certificate issued!");
  return (
    <Button disabled={pending} onClick={() => run()}>
      <Award className="size-4" /> Claim certificate
    </Button>
  );
}

export default function ResultsPage() {
  const results = useQuery(api.assessments.submissions.myResults, {});
  const certs = useQuery(api.certificates.mine, {});
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  return (
    <div className="space-y-8">
      <h1 className="text-3xl font-semibold">Graduation Square</h1>
      <RepeatClasses />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Certificates</h2>
        {certs === undefined || enrolments === undefined ? (
          <Skeleton className="h-24 w-full" />
        ) : (
          <>
            {certs.map((c) => (
              <div key={c._id} className="space-y-1 rounded-2xl border-4 border-double border-accent bg-card p-8 text-center print:border-black">
                <img src="/logo.png" alt="" width={64} height={64} className="mx-auto size-16" />
                <p className="text-xs uppercase tracking-[0.3em] text-muted-foreground">{c.kind === "commissioned" ? "Certificate of commissioning" : "Certificate of completion"}</p>
                <p className="font-serif text-3xl font-semibold">{c.studentName}</p>
                <p>{c.kind === "commissioned" ? "has defended their Prophetic Blueprint and is Commissioned" : `has completed ${c.programmeTitle}`}</p>
                <p className="text-sm text-muted-foreground">
                  Issued {fmtDate(c.issuedAt)} &middot; Verify at /verify/{c.code}
                </p>
                <Button variant="secondary" size="sm" className="print:hidden" onClick={() => window.print()}>
                  <Printer className="size-4" /> Print
                </Button>
              </div>
            ))}
            {programmeRows(enrolments)
              .filter((e) => !certs.some((c) => !c.kind && c.programmeId === e.programmeId))
              .map((e) => {
                const complete = e.doneLessons >= e.totalLessons;
                const pct = Math.round((e.doneLessons / e.totalLessons) * 100);
                return (
                  <div key={e.programmeId} className="space-y-3 rounded-2xl border bg-card p-5 shadow-sm">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold">{e.title}</p>
                        <p className="text-sm text-muted-foreground">{e.doneLessons} of {e.totalLessons} lessons done</p>
                      </div>
                      {complete ? (
                        <ClaimButton programmeId={e.programmeId} />
                      ) : (
                        <Badge variant="secondary" className="gap-1.5"><Lock className="size-3" /> Certificate locked</Badge>
                      )}
                    </div>
                    <Progress value={pct} aria-label={`${pct}% complete`} />
                    {!complete && <p className="text-xs text-muted-foreground">Finish every lesson and pass every assessment to claim your certificate.</p>}
                  </div>
                );
              })}
          </>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">My grades</h2>
        <GradeBreakdown />
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Assessment results</h2>
        {results === undefined ? (
          <Skeleton className="h-24 w-full" />
        ) : results.length === 0 ? (
          <p className="text-sm text-muted-foreground">No assessments submitted yet.</p>
        ) : (
          results.map(({ submission: s, assessment }) => (
            <div key={s._id} className="rounded-2xl border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">{assessment?.title}</p>
                {s.status === "submitted" ? (
                  <Badge variant="secondary">Awaiting review</Badge>
                ) : (
                  <Badge variant={s.passed ? "default" : "destructive"}>{s.score}% {s.passed ? "Passed" : "Not passed"}</Badge>
                )}
              </div>
              {s.feedback && <p className="mt-1 text-sm text-muted-foreground">Feedback: {s.feedback}</p>}
            </div>
          ))
        )}
      </section>
    </div>
  );
}
