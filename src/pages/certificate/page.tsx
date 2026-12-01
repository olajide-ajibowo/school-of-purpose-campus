import { useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useQuery } from "convex/react";
import { BadgeCheck, Download, ShieldCheck } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import Certificate, { CERT_H, CERT_W, type CertificateArt, type CertificateData } from "@/components/certificate/certificate.tsx";

const SAMPLE: CertificateData = {
  code: "SOP-SAMPLE01",
  studentName: "Adaeze Chukwuma",
  programmeTitle: "School of Purpose Programme",
  issuedAt: "2027-04-23T12:00:00.000Z",
  kind: null,
  cohortName: "January Cohort 2027",
};
const FALLBACK_ART: CertificateArt = { signatureUrl: null, stampUrl: null, signatoryName: "Olajide Ajibowo", signatoryTitle: "Founder", rcNumber: "" };

// Scales the A4 certificate to the screen; printing uses its true size.
function Fit({ children }: { children: React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setScale(Math.min(1, el.clientWidth / CERT_W)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className="w-full print:!w-auto">
      <div className="cert-scale mx-auto overflow-hidden rounded-lg shadow-2xl ring-1 ring-black/10 print:rounded-none print:shadow-none print:ring-0" style={{ width: CERT_W * scale, height: CERT_H * scale }}>
        <div className="cert-inner origin-top-left" style={{ transform: `scale(${scale})`, width: CERT_W, height: CERT_H }}>{children}</div>
      </div>
    </div>
  );
}

export default function CertificatePage() {
  const { code = "" } = useParams();
  const sample = code.toLowerCase() === "sample";
  const cert = useQuery(api.certificates.byCode, sample ? "skip" : { code });
  const art = useQuery(api.certificates.artwork, {});
  const data = sample ? SAMPLE : cert;

  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 print:m-0 print:max-w-none print:p-0">
      <style>{`@media print { @page { size: A4 landscape; margin: 0 } body * { visibility: hidden } .cert-print, .cert-print * { visibility: visible } .cert-print { position: fixed; inset: 0 } .cert-scale { width: ${CERT_W}px !important; height: ${CERT_H}px !important } .cert-inner { transform: none !important } }`}</style>
      {data === undefined || (!sample && art === undefined) ? (
        <Skeleton className="aspect-[1123/794] w-full rounded-lg" />
      ) : data === null ? (
        <div className="mx-auto max-w-md space-y-3 rounded-3xl border bg-card p-8 text-center">
          <p className="font-serif text-2xl font-semibold">No certificate found</p>
          <p className="text-sm text-muted-foreground">There is no certificate with the number {code.toUpperCase()}. Check the number and try again.</p>
          <Button asChild variant="secondary"><Link to="/verify">Verify a document</Link></Button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
            <div className="flex items-center gap-3">
              <span className="flex size-11 items-center justify-center rounded-2xl bg-accent/25 text-primary">{sample ? <ShieldCheck className="size-5" /> : <BadgeCheck className="size-5" />}</span>
              <div>
                <p className="font-semibold">{sample ? "Sample certificate" : "Genuine certificate"}</p>
                <p className="text-sm text-muted-foreground">{sample ? "This is how a School of Purpose certificate looks." : `Issued by The School of Purpose Global Ltd · ${data.code}`}</p>
              </div>
            </div>
            {!sample && <Button onClick={() => window.print()}><Download /> Download or print (PDF)</Button>}
          </div>
          <div className="cert-print"><Fit><Certificate data={data} art={art ?? FALLBACK_ART} sample={sample} /></Fit></div>
          {!sample && <p className="text-center text-xs text-muted-foreground print:hidden">To save as a PDF, choose "Save as PDF" as the printer. Set the layout to landscape and turn off headers and footers.</p>}
        </>
      )}
    </div>
  );
}
