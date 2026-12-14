import { useAction as useConvexAction, useMutation, useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { useLocalPrice } from "@/lib/local-price.ts";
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
import GradingPolicy from "./_components/grading-policy.tsx";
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
  const status = useQuery(api.certificates.claimStatus, { programmeId });
  const claim = useMutation(api.certificates.claim);
  const pay = useConvexAction(api.payments.certificate.start);
  const price = useLocalPrice(status?.fee);
  const { run, pending } = useAction(() => claim({ programmeId }), "Certificate issued!");
  const { run: runPay, pending: paying } = useAction(async () => {
    const r = await pay({ programmeId, currency: price?.currency ?? "NGN", returnOrigin: window.location.origin });
    window.location.href = r.authorizationUrl;
  });
  if (status === undefined) return <Skeleton className="h-9 w-40" />;
  if (status?.fee && !status.paid) {
    return (
      <div className="flex flex-col items-end gap-1 text-right">
        <Button disabled={paying} onClick={() => void runPay()}>
          <Award className="size-4" /> Get my certificate · {price?.main}
        </Button>
        {price?.approx && <span className="text-xs text-muted-foreground">{price.approx}</span>}
      </div>
    );
  }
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
              <div key={c._id} className="flex flex-wrap items-center gap-4 rounded-3xl border-2 border-accent/60 bg-card p-5 shadow-sm">
                <span className="flex size-14 shrink-0 items-center justify-center rounded-2xl bg-accent/25 text-primary"><Award className="size-7" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">{c.kind === "commissioned" ? "Certificate of commissioning" : "Certificate of completion"}</p>
                  <p className="font-serif text-2xl font-semibold">{c.studentName}</p>
                  <p className="text-sm text-muted-foreground">{c.programmeTitle} · Issued {fmtDate(c.issuedAt)} · {c.code}</p>
                </div>
                <Button asChild><Link to={`/certificate/${c.code}`}><Printer className="size-4" /> View and download</Link></Button>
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
                    {!complete && <p className="text-xs text-muted-foreground">Finish every lesson, pass your exams and defend your Blueprint to unlock your certificate.</p>}
                  </div>
                );
              })}
          </>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">My grades</h2>
        <GradeBreakdown />
        <GradingPolicy />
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
