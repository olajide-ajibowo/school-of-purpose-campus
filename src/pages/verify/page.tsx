import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "convex/react";
import { BadgeCheck, SearchX } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import InfoSections, { type InfoSection } from "@/components/info-sections.tsx";
import Brand from "@/components/brand.tsx";
import SkipLink from "@/components/skip-link.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { fmtDate } from "@/lib/dates.ts";

function Result({ code }: { code: string }) {
  const upper = code.toUpperCase();
  const isBlueprint = upper.startsWith("BP-");
  const isLetter = upper.startsWith("ADM-");
  const doc = useQuery(api.blueprint.verify, isBlueprint ? { code } : "skip");
  const letter = useQuery(api.academics.admission.verifyLetter, isLetter ? { code } : "skip");
  const cert = useQuery(api.certificates.verify, isBlueprint || isLetter ? "skip" : { code });
  if (isLetter) {
    if (letter === undefined) return <Skeleton className="h-32 w-full" />;
    if (letter === null) return <p className="text-center font-semibold">No admission letter found for {code}</p>;
    if (letter.revoked) {
      return (
        <div className="space-y-2 rounded-2xl border-2 border-destructive bg-card p-8 text-center">
          <p className="text-sm uppercase tracking-widest text-destructive">No longer valid</p>
          <p className="font-serif text-2xl font-semibold">{letter.fullName}</p>
          <p>This {letter.kind === "final" ? "final" : "provisional"} admission letter for {letter.programmeTitle} ({letter.cohortName}) was issued on {fmtDate(letter.issuedAt)}, but the admission has since been declined or withdrawn.</p>
          <p className="text-sm text-muted-foreground">{letter.code}</p>
        </div>
      );
    }
    return (
      <div className="space-y-2 rounded-2xl border-2 border-accent bg-card p-8 text-center">
        <BadgeCheck className="mx-auto size-10 text-primary" />
        <p className="text-sm uppercase tracking-widest text-muted-foreground">Valid {letter.kind === "final" ? "final" : "provisional"} admission letter</p>
        <p className="font-serif text-2xl font-semibold">{letter.fullName}</p>
        <p>{letter.programmeTitle} &middot; {letter.cohortName}</p>
        <p className="text-sm text-muted-foreground">Issued {fmtDate(letter.issuedAt)} &middot; {letter.code}</p>
      </div>
    );
  }
  if (isBlueprint) {
    if (doc === undefined) return <Skeleton className="h-32 w-full" />;
    if (doc === null) return <p className="text-center font-semibold">No document found for {code}</p>;
    return (
      <div className="space-y-2 rounded-2xl border-2 border-accent bg-card p-8 text-center">
        <BadgeCheck className="mx-auto size-10 text-primary" />
        <p className="text-sm uppercase tracking-widest text-muted-foreground">Valid Prophetic Blueprint</p>
        <p className="font-serif text-2xl font-semibold">{doc.studentName}</p>
        <p>Approved by {doc.lecturerName} (version {doc.version})</p>
        <p className="text-sm text-muted-foreground">{fmtDate(doc.approvedAt)} &middot; {doc.code}</p>
      </div>
    );
  }
  if (cert === undefined) return <Skeleton className="h-32 w-full" />;
  if (cert === null) {
    return (
      <div className="flex flex-col items-center gap-2 rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-8 text-center">
        <SearchX className="size-8 text-destructive" />
        <p className="font-semibold">No certificate found for {code}</p>
        <p className="text-sm text-muted-foreground">Check the code and try again.</p>
      </div>
    );
  }
  return (
    <div className="space-y-2 rounded-2xl border-2 border-accent bg-card p-8 text-center">
      <BadgeCheck className="mx-auto size-10 text-primary" />
      <p className="text-sm uppercase tracking-widest text-muted-foreground">Valid certificate</p>
      <p className="font-serif text-2xl font-semibold">{cert.studentName}</p>
      <p>{cert.programmeTitle}</p>
      <p className="text-sm text-muted-foreground">
        Issued {fmtDate(cert.issuedAt)} &middot; {cert.code}
      </p>
      <Button asChild variant="secondary" size="sm" className="mt-2"><Link to={`/certificate/${cert.code}`}>View the certificate</Link></Button>
    </div>
  );
}

const VERIFY_INFO: InfoSection[] = [
  { title: "Certificates", body: "Certificate codes begin with SOP- and are issued to students who complete a programme. A valid result shows the student's name, the programme and the date of issue." },
  { title: "Prophetic Blueprint documents", body: "Blueprint codes begin with BP- and belong to documents approved by a lecturer. A valid result shows the student, the approving lecturer, the version and the approval date." },
  { title: "Admission letters", body: "Admission letter codes begin with ADM- and are issued when the school gives provisional admission, and again for final admission after the interview. A valid result shows whether the letter is provisional or final, the student, the programme, the cohort and the date of issue." },
  { title: "If no document is found", body: "Check the code for typing mistakes and try again. If it still cannot be found, contact the school with the code and we will look into it." },
  { title: "Why verify", body: "Employers, churches and partners can use this free public page to confirm a student's achievement without needing an account." },
];

export default function VerifyPage() {
  const params = useParams();
  const [input, setInput] = useState(params.code ?? "");
  const [code, setCode] = useState(params.code ?? "");
  return (
    <div className="min-h-screen">
      <SkipLink />
      <header className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex h-16 max-w-3xl items-center px-4">
          <Brand />
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-xl space-y-6 px-4 py-12 outline-none">
        <h1 className="text-3xl font-semibold">Verify a document</h1>
        <p className="text-muted-foreground">
          Confirm that a School of Purpose certificate or Prophetic Blueprint is genuine by entering the code printed on the document.
        </p>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setCode(input.trim().toUpperCase());
          }}
        >
          <Input value={input} onChange={(e) => setInput(e.target.value)} placeholder="SOP-XXXXXXXX or BP-XXXXXXXXXX" />
          <Button type="submit">Verify</Button>
        </form>
        {code && <Result code={code} />}
        <InfoSections heading="About document verification" sections={VERIFY_INFO} />
        <Button asChild variant="link">
          <Link to="/">Back home</Link>
        </Button>
      </main>
    </div>
  );
}
