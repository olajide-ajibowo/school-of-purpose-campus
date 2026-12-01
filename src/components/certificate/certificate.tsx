import { useEffect, useMemo, useState } from "react";
import QRCode from "qrcode";
import "@fontsource/cinzel/500.css";
import "@fontsource/cinzel/700.css";
import "@fontsource/great-vibes/400.css";

// The printed certificate: A4 landscape (1123 x 794 CSS px). Every visual detail is drawn here, so the
// certificate looks the same on screen, in print and as a PDF.

export type CertificateData = {
  code: string;
  studentName: string;
  programmeTitle: string;
  issuedAt: string;
  kind: "commissioned" | null;
  cohortName: string | null;
};
export type CertificateArt = {
  signatureUrl: string | null;
  stampUrl: string | null;
  signatoryName: string;
  signatoryTitle: string;
  rcNumber: string;
};

export const CERT_W = 1123;
export const CERT_H = 794;

const PURPLE = "#3b1458";
const INK = "#24123a";
const GOLD_A = "#8a6a1f";
const GOLD_B = "#d8b45a";
const GOLD_C = "#f3dc96";

// Fine interlaced waves, like the security printing on banknotes and diplomas.
function guilloche(w: number, h: number, inset: number, band: number, lines: number, amp: number, waves: number): string[] {
  const paths: string[] = [];
  const x0 = inset, y0 = inset, x1 = w - inset, y1 = h - inset;
  const per = 2 * (x1 - x0) + 2 * (y1 - y0);
  for (let k = 0; k < lines; k++) {
    const phase = (k / lines) * Math.PI * 2;
    const offset = band / 2 + (Math.sin(phase * 2) * band) / 6;
    let d = "";
    const steps = 1400;
    for (let i = 0; i <= steps; i++) {
      const t = (i / steps) * per;
      let x: number, y: number, nx: number, ny: number;
      if (t < x1 - x0) { x = x0 + t; y = y0; nx = 0; ny = 1; }
      else if (t < x1 - x0 + (y1 - y0)) { x = x1; y = y0 + (t - (x1 - x0)); nx = -1; ny = 0; }
      else if (t < 2 * (x1 - x0) + (y1 - y0)) { x = x1 - (t - (x1 - x0) - (y1 - y0)); y = y1; nx = 0; ny = -1; }
      else { x = x0; y = y1 - (t - 2 * (x1 - x0) - (y1 - y0)); nx = 1; ny = 0; }
      const wv = Math.sin((t / per) * Math.PI * 2 * waves + phase) * amp + Math.sin((t / per) * Math.PI * 2 * waves * 3 + phase * 2) * (amp / 3);
      const px = x + nx * (offset + wv), py = y + ny * (offset + wv);
      d += `${i ? "L" : "M"}${px.toFixed(1)} ${py.toFixed(1)}`;
    }
    paths.push(d + "Z");
  }
  return paths;
}

// A rosette for the background and the seal.
function rosette(cx: number, cy: number, r: number, petals: number, lines: number, depth: number): string[] {
  const out: string[] = [];
  for (let k = 0; k < lines; k++) {
    const ph = (k / lines) * Math.PI * 2 / petals;
    let d = "";
    for (let i = 0; i <= 720; i++) {
      const a = (i / 720) * Math.PI * 2;
      const rr = r * (1 - depth / 2 + (depth / 2) * Math.cos(petals * (a + ph)));
      d += `${i ? "L" : "M"}${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`;
    }
    out.push(d + "Z");
  }
  return out;
}

function Seal({ rc, size = 168 }: { rc: string; size?: number }) {
  const r = size / 2;
  const ring = `THE SCHOOL OF PURPOSE GLOBAL LTD · ${rc ? `RC ${rc} · ` : ""}OFFICIAL SEAL · `;
  const teeth = Array.from({ length: 60 }, (_, i) => {
    const a = (i / 60) * Math.PI * 2;
    return `${(r + Math.cos(a) * r).toFixed(1)},${(r + Math.sin(a) * r).toFixed(1)} ${(r + Math.cos(a + Math.PI / 60) * (r - 7)).toFixed(1)},${(r + Math.sin(a + Math.PI / 60) * (r - 7)).toFixed(1)}`;
  }).join(" ");
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <defs>
        <radialGradient id="sealGold" cx="35%" cy="30%" r="80%">
          <stop offset="0%" stopColor={GOLD_C} />
          <stop offset="45%" stopColor={GOLD_B} />
          <stop offset="100%" stopColor={GOLD_A} />
        </radialGradient>
        <path id="sealText" d={`M ${r} ${r} m -${r * 0.74} 0 a ${r * 0.74} ${r * 0.74} 0 1 1 ${r * 1.48} 0 a ${r * 0.74} ${r * 0.74} 0 1 1 -${r * 1.48} 0`} />
      </defs>
      <polygon points={teeth} fill="url(#sealGold)" />
      <circle cx={r} cy={r} r={r * 0.9} fill="url(#sealGold)" stroke={GOLD_A} strokeWidth="1" />
      <circle cx={r} cy={r} r={r * 0.86} fill="none" stroke="#fff8dc" strokeOpacity="0.6" strokeWidth="1" />
      <text fontFamily="Cinzel, serif" fontSize={size * 0.068} fontWeight="700" fill="#4a3208">
        <textPath href="#sealText" startOffset="0" textLength={2 * Math.PI * r * 0.74 - 4} lengthAdjust="spacing">{ring}</textPath>
      </text>
      {/* A large cream centre so the full logo reads clearly */}
      <circle cx={r} cy={r} r={r * 0.63} fill="#fffaf0" stroke={GOLD_A} strokeWidth="1.5" />
      <circle cx={r} cy={r} r={r * 0.585} fill="none" stroke={GOLD_B} strokeWidth="0.8" strokeDasharray="1.5 2.5" />
      <image href="/brand/logo-mark.png" x={r - r * 0.43} y={r - r * 0.49} width={r * 0.86} height={r * 0.97} preserveAspectRatio="xMidYMid meet" />
    </svg>
  );
}

export function useQr(code: string) {
  const [src, setSrc] = useState<string | null>(null);
  useEffect(() => {
    void QRCode.toDataURL(`https://schoolofpurposeglobal.com/verify/${code}`, { margin: 0, width: 220, color: { dark: INK, light: "#00000000" }, errorCorrectionLevel: "M" }).then(setSrc);
  }, [code]);
  return src;
}

const longDate = (iso: string) => new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export default function Certificate({ data, art, sample }: { data: CertificateData; art: CertificateArt; sample?: boolean }) {
  const border = useMemo(() => guilloche(CERT_W, CERT_H, 26, 30, 14, 5, 46), []);
  const bg = useMemo(() => rosette(CERT_W / 2, CERT_H / 2 + 10, 300, 18, 26, 0.45), []);
  const qr = useQr(data.code);
  const commissioned = data.kind === "commissioned";
  const isSop = /school of purpose programme/i.test(data.programmeTitle);
  const nameSize = data.studentName.length > 28 ? 50 : data.studentName.length > 20 ? 60 : 70;

  return (
    <div
      className="relative overflow-hidden"
      style={{ width: CERT_W, height: CERT_H, background: "radial-gradient(ellipse at 50% 40%, #fffdf7 0%, #fbf6ea 60%, #f3ead3 100%)", color: INK, fontFamily: "Figtree, sans-serif" }}
    >
      {/* Security printing */}
      <svg className="absolute inset-0" width={CERT_W} height={CERT_H} aria-hidden="true">
        <defs>
          <linearGradient id="certGold" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor={GOLD_A} /><stop offset="50%" stopColor={GOLD_B} /><stop offset="100%" stopColor={GOLD_A} />
          </linearGradient>
        </defs>
        <g opacity="0.07">{bg.map((d, i) => <path key={i} d={d} fill="none" stroke={PURPLE} strokeWidth="0.6" />)}</g>
        <rect x="14" y="14" width={CERT_W - 28} height={CERT_H - 28} fill="none" stroke={PURPLE} strokeWidth="3" />
        <g opacity="0.85">{border.map((d, i) => <path key={i} d={d} fill="none" stroke={i % 2 ? "url(#certGold)" : PURPLE} strokeWidth={i % 2 ? 0.7 : 0.45} />)}</g>
        <rect x="64" y="64" width={CERT_W - 128} height={CERT_H - 128} fill="none" stroke="url(#certGold)" strokeWidth="1.5" />
        <rect x="70" y="70" width={CERT_W - 140} height={CERT_H - 140} fill="none" stroke={PURPLE} strokeWidth="0.6" />
        {[[70, 70, 0], [CERT_W - 70, 70, 90], [CERT_W - 70, CERT_H - 70, 180], [70, CERT_H - 70, 270]].map(([x, y, rot]) => (
          <g key={`${x}-${y}`} transform={`translate(${x} ${y}) rotate(${rot})`}>
            <path d="M0 0 L34 0 M0 0 L0 34 M6 6 L22 6 M6 6 L6 22" stroke="url(#certGold)" strokeWidth="2.2" fill="none" />
            <circle cx="6" cy="6" r="3" fill={GOLD_B} />
          </g>
        ))}
      </svg>

      {/* Microtext along the inner frame */}
      <div aria-hidden="true" className="absolute overflow-hidden whitespace-nowrap" style={{ left: 74, right: 74, top: 74, fontSize: 4.6, letterSpacing: 0.6, color: PURPLE, opacity: 0.55 }}>
        {`SCHOOL OF PURPOSE · ${data.code} · VERIFY AT SCHOOLOFPURPOSEGLOBAL.COM/VERIFY · `.repeat(14)}
      </div>
      <div aria-hidden="true" className="absolute overflow-hidden whitespace-nowrap" style={{ left: 74, right: 74, bottom: 74, fontSize: 4.6, letterSpacing: 0.6, color: PURPLE, opacity: 0.55 }}>
        {`THE SCHOOL OF PURPOSE GLOBAL LTD · ${data.code} · EVERYBODY IS BORN PREGNANT WITH PURPOSE · `.repeat(14)}
      </div>

      {sample && (
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 flex items-center justify-center" style={{ transform: "rotate(-24deg)" }}>
          <span style={{ fontFamily: "Cinzel, serif", fontSize: 150, fontWeight: 700, color: PURPLE, opacity: 0.06, letterSpacing: 18 }}>SAMPLE</span>
        </div>
      )}

      <div className="absolute flex flex-col items-center text-center" style={{ left: 110, right: 110, top: 92 }}>
        <img src="/brand/logo-mark.png" alt="" style={{ height: 70, width: "auto" }} />
        <p style={{ fontFamily: "Cinzel, serif", fontWeight: 700, fontSize: 17, letterSpacing: 7, color: PURPLE, marginTop: 8 }}>THE SCHOOL OF PURPOSE GLOBAL</p>
        <p style={{ fontFamily: "Fraunces, serif", fontStyle: "italic", fontSize: 54, lineHeight: 1.05, color: PURPLE, marginTop: 12 }}>
          {commissioned ? "Certificate of Commissioning" : "Certificate of Completion"}
        </p>
        <div style={{ display: "flex", alignItems: "center", gap: 12, marginTop: 12 }}>
          <span style={{ width: 90, height: 1, background: `linear-gradient(90deg, transparent, ${GOLD_B})` }} />
          <span style={{ fontFamily: "Cinzel, serif", fontSize: 12, letterSpacing: 4, color: GOLD_A }}>THIS IS TO CERTIFY THAT</span>
          <span style={{ width: 90, height: 1, background: `linear-gradient(90deg, ${GOLD_B}, transparent)` }} />
        </div>
        <p style={{ fontFamily: "'Great Vibes', cursive", fontSize: nameSize, lineHeight: 1.2, color: INK, marginTop: 6 }}>{data.studentName}</p>
        <div style={{ width: 520, height: 1, background: `linear-gradient(90deg, transparent, ${GOLD_A}, transparent)`, marginTop: -2 }} />
        <p style={{ fontFamily: "Fraunces, serif", fontSize: 17.5, lineHeight: 1.55, color: "#3d2f52", maxWidth: 760, marginTop: 14 }}>
          {commissioned ? (
            <>having presented and defended a Prophetic Blueprint before a panel of the School, is hereby commissioned to live and serve in the purpose for which they were born.</>
          ) : isSop ? (
            <>has satisfactorily completed the <b style={{ color: PURPLE }}>School of Purpose Programme</b>, a thirteen-week course of study through the four phases of Awaken, Discover, Become and Deploy, and has presented and defended a Prophetic Blueprint before a panel of the School.</>
          ) : (
            <>has satisfactorily completed the programme of study in <b style={{ color: PURPLE }}>{data.programmeTitle}</b>, meeting every requirement set by the School.</>
          )}
        </p>
        <p style={{ fontFamily: "Cinzel, serif", fontSize: 11.5, letterSpacing: 2.5, color: "#6a5a7e", marginTop: 12 }}>
          {data.cohortName ? `${data.cohortName.toUpperCase()} · ` : ""}AWARDED {longDate(data.issuedAt).toUpperCase()}
        </p>
      </div>

      {/* Signature, seal, verification */}
      <div className="absolute flex items-end justify-between" style={{ left: 120, right: 120, bottom: 96 }}>
        <div style={{ width: 280, textAlign: "center", position: "relative" }}>
          <div style={{ height: 70, display: "flex", alignItems: "flex-end", justifyContent: "center", position: "relative" }}>
            {art.signatureUrl ? (
              <img src={art.signatureUrl} alt="" style={{ maxHeight: 80, maxWidth: 240, position: "relative", mixBlendMode: "multiply", filter: "contrast(1.6) brightness(0.8)" }} />
            ) : (
              <span style={{ fontFamily: "'Great Vibes', cursive", fontSize: 44, color: "#1f2a6b", position: "relative", lineHeight: 1 }}>{art.signatoryName}</span>
            )}
          </div>
          <div style={{ height: 1, background: INK, opacity: 0.6, marginTop: 4 }} />
          <p style={{ fontFamily: "Cinzel, serif", fontWeight: 700, fontSize: 13, letterSpacing: 1.5, marginTop: 6 }}>{art.signatoryName.toUpperCase()}</p>
          <p style={{ fontSize: 12, color: "#6a5a7e" }}>{art.signatoryTitle}, School of Purpose</p>
        </div>

        <div style={{ marginBottom: 2 }}>
          {/* The school's official stamp; the drawn seal only when no stamp has been saved. */}
          {art.stampUrl ? <img src={art.stampUrl} alt="School of Purpose official stamp" style={{ width: 170, height: 170, objectFit: "contain", transform: "rotate(-6deg)", mixBlendMode: "multiply" }} /> : <Seal rc={art.rcNumber} size={166} />}
        </div>

        <div style={{ width: 280, display: "flex", alignItems: "flex-end", justifyContent: "flex-end", gap: 12 }}>
          <div style={{ textAlign: "right" }}>
            <p style={{ fontFamily: "Cinzel, serif", fontSize: 10.5, letterSpacing: 2, color: "#6a5a7e" }}>CERTIFICATE NO.</p>
            <p style={{ fontFamily: "'Geist Mono', monospace", fontWeight: 600, fontSize: 15, color: PURPLE, letterSpacing: 1 }}>{data.code}</p>
            <p style={{ fontSize: 10.5, color: "#6a5a7e", marginTop: 6, lineHeight: 1.4 }}>Scan or visit<br /><b style={{ color: INK }}>schoolofpurposeglobal.com/verify</b><br />to confirm it is genuine</p>
          </div>
          <div style={{ padding: 6, background: "#fffdf7", border: `1px solid ${GOLD_B}`, borderRadius: 6 }}>
            {qr ? <img src={qr} alt={`QR code to verify certificate ${data.code}`} style={{ width: 84, height: 84 }} /> : <div style={{ width: 84, height: 84 }} />}
          </div>
        </div>
      </div>
    </div>
  );
}

export { Seal };
