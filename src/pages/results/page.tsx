import { useAction as useConvexAction, useMutation, useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { useLocalPrice } from "@/lib/local-price.ts";
import RepeatClasses from "@/components/repeat-classes.tsx";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useRef, useState } from "react";
import Certificate, { CERT_H, CERT_W, type CertificateArt, type CertificateData } from "@/components/certificate/certificate.tsx";
import { Award, Check, Lock, Printer } from "lucide-react";
import { PASS_MARK, WEIGHTS } from "@/convex/grades/scale.ts";
import { useViewer } from "@/hooks/use-viewer.ts";
import { levelName } from "@/lib/levels.ts";
import { cn } from "@/lib/utils.ts";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useAction } from "@/hooks/use-action.ts";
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

const PHASE_RING: Record<number, { ring: string; key: string }> = {
  100: { ring: "#BFEBD0", key: "#8BD9A8" },
  200: { ring: "#F7C9DE", key: "#F2A7C9" },
  300: { ring: "#DCCBF0", key: "#C7AEE8" },
  400: { ring: "#F8DFAE", key: "#F0C77A" },
};

function Step({ n, title, note, state, children }: { n: number; title: string; note?: string; state: "done" | "now" | "later"; children?: React.ReactNode }) {
  return (
    <li style={{ "--d": `${(n - 1) * 260}ms` } as React.CSSProperties} className="step-in relative flex gap-4 pb-6 last:pb-0 sm:gap-[1.125rem] [&:not(:last-child)]:before:absolute [&:not(:last-child)]:before:bottom-0.5 [&:not(:last-child)]:before:left-[0.9rem] [&:not(:last-child)]:before:top-9 [&:not(:last-child)]:before:w-0.5 [&:not(:last-child)]:before:bg-[#E4DAF0] sm:[&:not(:last-child)]:before:left-[1.0625rem]">
      <span className={cn(
        "relative z-[1] flex size-[1.875rem] shrink-0 items-center justify-center rounded-full text-[13px] font-bold sm:size-9 sm:text-sm",
        state === "done" ? "bg-[#2C7A4E] text-white" : state === "now" ? "step-pulse bg-[#5B2A86] text-white shadow-[0_0_0_6px_rgba(91,42,134,.14)]" : "bg-white text-[#9A90A3] shadow-[inset_0_0_0_2px_#E4DAF0]",
      )}>
        {state === "done" ? <Check className="size-4" aria-label="Done" /> : n}
      </span>
      <span className="min-w-0 flex-1 pt-1 sm:pt-1.5">
        <span className={cn("bento-display block text-base font-bold sm:text-[1.1875rem]", state === "later" && "text-[#3C3542]")}>{title}</span>
        {note && <span className="block text-[13px] text-[#6F6578] sm:text-sm">{note}</span>}
        {children}
      </span>
    </li>
  );
}

// The real certificate design, filled in with the student's name, scaled to fit.
// It shows as a sample, without the signature or stamp, until the certificate is issued.
function CertPreview({ name, programme }: { name: string; programme: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(el.clientWidth / CERT_W));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const data: CertificateData = { code: "SOP-PREVIEW", studentName: name, programmeTitle: programme, issuedAt: new Date().toISOString(), kind: null, cohortName: null };
  const art: CertificateArt = { signatureUrl: null, stampUrl: null, signatoryName: "Olajide Ajibowo", signatoryTitle: "Founder", rcNumber: "" };
  return (
    <div ref={box} className="relative w-full min-w-0 overflow-hidden" style={{ height: CERT_H * scale, filter: "blur(1px)" }} aria-label={`Preview of your certificate with the name ${name}`} role="img">
      {scale > 0 && <div className="absolute left-0 top-0 origin-top-left" style={{ transform: `scale(${scale})`, width: CERT_W, height: CERT_H }}><Certificate data={data} art={art} sample /></div>}
    </div>
  );
}

function CertificateRoad({ row, name }: { row: ProgrammeRow; name: string }) {
  const st = useQuery(api.certificates.steps, { programmeId: row.programmeId });
  const lessons = st?.lessons ?? { done: row.doneLessons, total: row.totalLessons };
  const s1 = lessons.total > 0 && lessons.done >= lessons.total;
  const s2 = !!st && st.assessments.done >= st.assessments.total;
  const s3 = !!st && (!st.finalExam.open ? false : st.finalExam.passed);
  const s4 = !!st && (!st.defence.needed || st.defence.done);
  const states = [s1, s1 && s2, s1 && s2 && s3, s1 && s2 && s3 && s4];
  const firstOpen = states.findIndex((x) => !x);
  const stateOf = (i: number, done: boolean): "done" | "now" | "later" => (done ? "done" : i === firstOpen ? "now" : "later");
  const all = firstOpen === -1;
  const pct = lessons.total ? Math.max(2, Math.round((lessons.done / lessons.total) * 100)) : 0;
  return (
    <section className="grid items-center gap-8 overflow-hidden rounded-[1.75rem] bg-[radial-gradient(120%_140%_at_0%_0%,#EFE4FA_0%,#F6F1FB_45%,#E6F6EC_100%)] px-[1.125rem] py-6 text-[#17121C] sm:rounded-[2.5rem] sm:p-10 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)] lg:gap-16 lg:py-14 lg:pl-16 lg:pr-14">
      <div className="relative">
        <div aria-hidden="true" className="absolute inset-0 hidden translate-x-3.5 translate-y-[1.125rem] rotate-[2.2deg] rounded-[0.875rem] bg-white/55 sm:block" />
        <div className="relative overflow-hidden rounded-[0.625rem] shadow-[0_30px_60px_-24px_rgba(46,17,71,.35),0_2px_6px_rgba(46,17,71,.06)] sm:rounded-[0.875rem]">
          <CertPreview name={name} programme={row.title} />
          {!all && (
            <div className="absolute inset-0 flex items-end justify-center rounded-[0.625rem] bg-[linear-gradient(180deg,rgba(255,255,255,0)_72%,rgba(255,255,255,.75)_100%)] pb-3 sm:rounded-[0.875rem] sm:pb-[1.375rem]">
              <span className="inline-flex items-center gap-2 rounded-full bg-[#2E1147] px-3 py-1.5 text-[11px] font-semibold text-white sm:px-4 sm:py-2 sm:text-[13px]"><Lock className="size-3.5" aria-hidden="true" /> Yours when all four steps are done</span>
            </div>
          )}
        </div>
      </div>
      <div>
        <h2 className="bento-display text-2xl font-bold leading-tight text-[#2E1147] sm:text-4xl">{all ? "You've done it." : "Four steps to your certificate."}</h2>
        <p className="mb-5 mt-2 text-sm text-[#6F6578] sm:mb-7 sm:text-base">{row.title}. {all ? "Claim your certificate below." : `You're on step ${firstOpen + 1}.`}</p>
        <ol>
          <Step n={1} title="Finish every lesson" state={stateOf(0, states[0])}>
            <span className="mt-2 flex items-center gap-3 sm:mt-2.5">
              <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#E4DAF0]"><span className="step-fill block h-full rounded-full bg-[#5B2A86]" style={{ width: `${pct}%` }} /></span>
              <span className="text-[13px] font-semibold tabular-nums text-[#5B2A86] sm:text-sm">{lessons.done} of {lessons.total}</span>
            </span>
          </Step>
          <Step n={2} title="Pass every assessment" note={st && st.assessments.total > 0 ? `${st.assessments.done} of ${st.assessments.total} passed` : "Quizzes and assignments in each course."} state={stateOf(1, states[1])} />
          <Step n={3} title="Pass the final exam" note={st?.finalExam.passed ? "Passed" : st?.finalExam.open ? "The exam is open." : "Opens later in the programme."} state={stateOf(2, states[2])} />
          <Step n={4} title="Defend your Prophetic Blueprint" note={st?.defence.done ? "Signed off by the panel" : "Present it to the panel."} state={stateOf(3, states[3])} />
        </ol>
        {all && <div className="mt-6"><ClaimButton programmeId={row.programmeId} /></div>}
      </div>
    </section>
  );
}

function GradeRing() {
  const g = useQuery(api.grades.student.myGrades, {});
  const [open, setOpen] = useState<number | null>(null);
  if (g === undefined) return <Skeleton className="h-64 rounded-[2rem]" />;
  if (!g || g.courses.length === 0) return null;
  const graded = g.courses.filter((c) => c.points !== null).length;
  const arc = (2 * Math.PI * 80) / 4 - 9;
  return (
    <section className="flex flex-col gap-6 rounded-[1.625rem] bg-card p-5 ring-1 ring-inset ring-border sm:flex-row sm:items-center sm:gap-10 sm:rounded-[2rem] sm:px-9 sm:py-8">
      <svg viewBox="0 0 200 200" role="img" aria-label={`Overall grade ${g.cgpa?.toFixed(2) ?? "not yet"} of 4.00`} className="mx-auto size-40 shrink-0 sm:mx-0 sm:size-[13.125rem]">
        <g fill="none" strokeWidth="16" strokeLinecap="round">
          {g.levels.slice(0, 4).map((l, i) => {
            const c = PHASE_RING[l.level] ?? PHASE_RING[100]!;
            const fill = l.gpa !== null ? Math.max(0.04, l.gpa / 4) : 0;
            return (
              <g key={l.level} transform={`rotate(${-86 + i * 90} 100 100)`}>
                <circle cx="100" cy="100" r="80" stroke={c.ring} strokeDasharray={`${arc} 999`} />
                {fill > 0 && <circle cx="100" cy="100" r="80" stroke={c.key} strokeDasharray={`${arc * fill} 999`} />}
              </g>
            );
          })}
        </g>
        <text x="100" y="104" textAnchor="middle" fontFamily="Inter Tight, Inter, sans-serif" fontWeight="800" fontSize="46" letterSpacing="-1.5" fill="currentColor">{g.cgpa !== null ? g.cgpa.toFixed(2) : "-"}</text>
        <text x="100" y="130" textAnchor="middle" fontFamily="Inter, sans-serif" fontSize="13" className="fill-muted-foreground">of 4.00</text>
      </svg>
      <div className="min-w-0 flex-1">
        <h2 className="font-sans text-sm font-semibold text-muted-foreground">Your grades</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{graded} of {g.courses.length} courses graded. Each part of the ring fills as you score.</p>
        <ul className="mt-4 grid gap-1">
          {g.levels.map((l) => {
            const c = PHASE_RING[l.level] ?? PHASE_RING[100]!;
            const list = g.courses.filter((x) => x.level === l.level);
            const isOpen = open === l.level;
            return (
              <li key={l.level}>
                <button type="button" onClick={() => setOpen(isOpen ? null : l.level)} aria-expanded={isOpen} className={cn("flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2.5 text-left hover:bg-[#F6F2FA] dark:hover:bg-muted", isOpen && "bg-[#F6F2FA] dark:bg-muted")}>
                  <span className="size-3 shrink-0 rounded" style={{ background: c.key }} />
                  <span className="flex-1 font-semibold">{levelName(l.level)}</span>
                  <span className="text-[13px] text-muted-foreground">{l.gradedCourses ? `${l.gradedCourses} of ${list.length} graded` : "Not graded yet"}</span>
                  <span className={cn("bento-display w-11 text-right font-extrabold", l.gpa === null && "text-muted-foreground/60")}>{l.gpa !== null ? l.gpa.toFixed(2) : "-"}</span>
                </button>
                {isOpen && (
                  <ul className="mb-2 ml-9 mt-1 divide-y rounded-2xl ring-1 ring-inset ring-border">
                    {list.map((x) => (
                      <li key={x.courseId} className="flex items-center gap-3 px-3.5 py-2.5 text-sm">
                        <span className="min-w-0 flex-1 truncate">{x.title}</span>
                        <span className={cn("shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold", x.letter === null ? "bg-secondary text-muted-foreground" : x.passed ? "bg-[#DFF5E7] text-[#123D26]" : "bg-[#FCE4F0] text-[#5A1638]")}>
                          {x.letter === null ? "Not graded" : `${x.letter}, ${x.total}%`}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function HowGraded() {
  const [full, setFull] = useState(false);
  const parts = [
    { pct: WEIGHTS.exams, label: "Exams", color: "#5B2A86" },
    { pct: WEIGHTS.assessments, label: "Class work", color: "#C2387F" },
    { pct: WEIGHTS.attendance, label: "Attendance", color: "#2C7A4E" },
    { pct: WEIGHTS.participation, label: "Participation", color: "#E9A23B" },
  ];
  return (
    <section className="flex flex-col rounded-[1.625rem] bg-card p-5 ring-1 ring-inset ring-border sm:rounded-[2rem] sm:p-8">
      <h2 className="font-sans text-sm font-semibold text-muted-foreground">How you're graded</h2>
      <p className="bento-display mt-2 text-2xl font-extrabold sm:text-[1.875rem]">Pass mark: {PASS_MARK}%</p>
      <div className="mt-4 flex h-3 gap-[3px] sm:mt-5" aria-hidden="true">
        {parts.map((p) => <span key={p.label} className="rounded-full" style={{ width: `${p.pct}%`, background: p.color }} />)}
      </div>
      <ul className="mt-3.5 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:mt-4">
        {parts.map((p) => <li key={p.label}><b>{p.pct}%</b> {p.label}</li>)}
      </ul>
      <button type="button" onClick={() => setFull((f) => !f)} aria-expanded={full} className="mt-auto cursor-pointer self-start pt-5 text-sm font-semibold text-primary hover:underline">
        {full ? "Hide the full rules" : "See the full rules and letter grades"}
      </button>
      {full && <div className="mt-4"><GradingPolicy /></div>}
    </section>
  );
}

export default function ResultsPage() {
  const results = useQuery(api.assessments.submissions.myResults, {});
  const certs = useQuery(api.certificates.mine, {});
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  const { viewer } = useViewer();
  const name = viewer?.displayName ?? viewer?.name ?? "Your name";
  const rows = enrolments ? programmeRows(enrolments).filter((e) => !certs?.some((c) => !c.kind && c.programmeId === e.programmeId)) : [];
  return (
    <div className="mx-auto w-full min-w-0 max-w-6xl space-y-4 sm:space-y-[1.125rem]">
      <h1 className="bento-display pb-2 text-[2.25rem] font-extrabold leading-[1.02] sm:pb-3 sm:text-6xl sm:leading-none">
        Graduation Square.<br /><span className="text-[#7E748A] dark:text-muted-foreground">Where the journey is crowned.</span>
      </h1>
      <RepeatClasses />

      {certs === undefined || enrolments === undefined ? <Skeleton className="h-96 rounded-[2.5rem]" /> : (
        <>
          {certs.map((c) => (
            <section key={c._id} className="flex flex-col gap-5 rounded-[1.75rem] bg-[linear-gradient(120deg,#E3D4F5,#CFF0DC)] p-6 text-[#17121C] sm:flex-row sm:items-center sm:gap-6 sm:rounded-[2rem] sm:px-9 sm:py-8">
              <span className="flex size-16 shrink-0 items-center justify-center rounded-[1.375rem] bg-[#5B2A86] sm:size-[5.25rem] sm:rounded-[1.625rem]"><Award className="size-8 text-[#8BE3AB] sm:size-10" aria-hidden="true" /></span>
              <span className="min-w-0 flex-1">
                <span className="block text-[13px] font-semibold opacity-75">{c.kind === "commissioned" ? "Certificate of commissioning" : "Certificate of completion"}</span>
                <span className="bento-display block text-[1.75rem] font-extrabold sm:text-[2.125rem]">{c.studentName}</span>
                <span className="text-sm opacity-80">{c.programmeTitle}. Issued {fmtDate(c.issuedAt)}. {c.code}</span>
              </span>
              <Link to={`/certificate/${c.code}`} className="inline-flex h-[3.25rem] items-center justify-center gap-2 rounded-full bg-[#17121C] px-6 font-semibold text-white"><Printer className="size-4" aria-hidden="true" /> View and download</Link>
            </section>
          ))}
          {rows.map((row) => <CertificateRoad key={row.programmeId} row={row} name={name} />)}
        </>
      )}

      <div className="grid gap-4 sm:gap-[1.125rem] lg:grid-cols-[1.35fr_1fr]">
        <GradeRing />
        <HowGraded />
      </div>

      <section className="space-y-3.5 pt-6 sm:pt-8">
        <h2 className="bento-display text-[1.375rem] font-bold sm:text-3xl">Assessment results</h2>
        {results === undefined ? (
          <Skeleton className="h-24 rounded-[1.625rem]" />
        ) : results.length === 0 ? (
          <p className="rounded-[1.25rem] bg-card p-4 text-sm text-muted-foreground ring-1 ring-inset ring-border sm:p-5">Your results will show here after you submit your first assessment.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
            {results.map(({ submission: s, assessment }) => (
              <div key={s._id} className="rounded-[1.625rem] bg-card px-6 py-5 ring-1 ring-inset ring-border">
                <span className={cn("inline-block rounded-full px-3 py-1 text-xs font-semibold", s.status === "submitted" ? "bg-[#FFF1D6] text-[#4D3405]" : s.passed ? "bg-[#DFF5E7] text-[#123D26]" : "bg-[#FCE4F0] text-[#5A1638]")}>
                  {s.status === "submitted" ? "Waiting for marking" : `${s.passed ? "Passed" : "Not passed"}, ${s.score}%`}
                </span>
                <span className="bento-display mt-3 block text-lg font-bold leading-tight sm:text-[1.1875rem]">{assessment?.title}</span>
                {s.feedback && <span className="mt-1 block text-[13px] text-muted-foreground">"{s.feedback}"</span>}
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
