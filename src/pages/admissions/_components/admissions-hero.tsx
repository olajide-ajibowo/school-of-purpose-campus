import { useEffect, useId, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Download } from "lucide-react";
import { CURRICULUM_PDF } from "./curriculum-card.tsx";

const SEEN = "sop-gate-opened";
const PHOTO = "/gallery/dope-2026/p118.webp";

type Props = { weeks: number | undefined; startLabel: string | undefined };

// Adire-style motifs (eleko dots and rings, oniko tie circles, river lines) in campus purple and mint.
function AdirePattern({ id }: { id: string }) {
  return (
    <svg aria-hidden="true" className="absolute size-0">
      <defs>
        <pattern id={id} width="120" height="120" patternUnits="userSpaceOnUse">
          <rect width="120" height="120" fill="#2b1545" />
          <circle cx="30" cy="30" r="20" fill="none" stroke="#7be0a8" strokeOpacity=".45" strokeWidth="2" />
          <circle cx="30" cy="30" r="13" fill="none" stroke="#7be0a8" strokeOpacity=".3" strokeWidth="1.5" strokeDasharray="2 4" />
          <circle cx="30" cy="30" r="4" fill="#7be0a8" fillOpacity=".55" />
          {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
            <circle key={a} cx={30 + Math.cos((a * Math.PI) / 180) * 25} cy={30 + Math.sin((a * Math.PI) / 180) * 25} r="1.6" fill="#c9a7f0" fillOpacity=".6" />
          ))}
          <path d="M70 12 q10 8 20 0 t20 0 M70 24 q10 8 20 0 t20 0 M70 36 q10 8 20 0 t20 0" fill="none" stroke="#c9a7f0" strokeOpacity=".35" strokeWidth="1.6" />
          <path d="M12 70 l36 36 M48 70 l-36 36" stroke="#c9a7f0" strokeOpacity=".3" strokeWidth="1.6" />
          <circle cx="30" cy="88" r="5" fill="none" stroke="#7be0a8" strokeOpacity=".4" strokeWidth="1.5" />
          <path d="M90 66 c-14 10 -14 30 0 42 c14 -12 14 -32 0 -42 z" fill="none" stroke="#7be0a8" strokeOpacity=".4" strokeWidth="1.6" />
          <path d="M90 70 v34" stroke="#7be0a8" strokeOpacity=".3" strokeWidth="1.2" />
          {[0, 1, 2, 3, 4].map((i) => (
            <circle key={i} cx={64 + i * 12} cy="58" r="1.4" fill="#7be0a8" fillOpacity=".45" />
          ))}
        </pattern>
      </defs>
    </svg>
  );
}

// One door leaf. Closed, it fills half the gate; open, it swings back and stays as a carved frame at the edge.
function Door({ side, patternId, open }: { side: "l" | "r"; patternId: string; open: boolean }) {
  const left = side === "l";
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-y-0 z-20 w-[50.2%] overflow-hidden transition-transform duration-[2200ms] ease-[cubic-bezier(.65,0,.2,1)] ${
        left ? "left-0 origin-left" : "right-0 origin-right"
      } ${open ? (left ? "[transform:rotateY(87deg)] sm:[transform:rotateY(78deg)]" : "[transform:rotateY(-87deg)] sm:[transform:rotateY(-78deg)]") : ""}`}
    >
      <svg className="absolute inset-0 size-full">
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
      <span className="absolute inset-4 rounded-[12px] border-2 border-[#7be0a8]/55" />
      <span className="absolute inset-8 rounded-[8px] border border-[#c9a7f0]/30" />
      <span className={`absolute inset-y-0 w-[3px] bg-[#7be0a8] ${left ? "right-0" : "left-0"}`} />
      <span className={`absolute top-1/2 h-28 w-4 -translate-y-1/2 rounded-full bg-[#7be0a8] shadow-[0_0_24px_rgba(123,224,168,0.6)] ${left ? "right-8" : "left-8"}`} />
    </div>
  );
}

// The Admissions Gate welcome: the doors swing back to frame a photo of our people and the invitation.
export default function AdmissionsHero({ weeks, startLabel }: Props) {
  const reduce = useReducedMotion();
  const patternId = `adire-${useId().replace(/:/g, "")}`;
  // The doors open once per visit; after that, and for reduced motion, the gate starts open.
  const [open, setOpen] = useState(() => {
    try {
      return sessionStorage.getItem(SEEN) === "1";
    } catch {
      return false;
    }
  });
  useEffect(() => {
    if (open) return;
    if (reduce) {
      setOpen(true);
      return;
    }
    const t = setTimeout(() => {
      setOpen(true);
      try {
        sessionStorage.setItem(SEEN, "1");
      } catch {
        /* private mode */
      }
    }, 350);
    return () => clearTimeout(t);
  }, [open, reduce]);

  const reveal = (delay: string) =>
    `transition-all duration-1000 ease-[cubic-bezier(.2,.8,.2,1)] ${delay} ${open ? "translate-y-0 opacity-100" : "translate-y-6 opacity-0"}`;

  return (
    <section className="relative isolate h-[560px] overflow-hidden rounded-[28px] bg-[#120a1c] text-white [perspective:1600px] dark:ring-1 dark:ring-white/10 sm:h-[min(72vh,620px)] sm:min-h-[540px]">
      <AdirePattern id={patternId} />

      <img
        src={PHOTO}
        alt=""
        aria-hidden="true"
        className={`absolute inset-0 size-full object-cover object-[center_35%] transition-[transform,opacity] duration-[2600ms] ease-out ${open ? "scale-100 opacity-100" : "scale-110 opacity-0"}`}
      />
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_50%_45%,rgba(18,10,28,0.66)_0%,rgba(18,10,28,0.84)_55%,rgba(18,10,28,0.96)_100%)]" />
      <div aria-hidden="true" className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-[#120a1c] to-transparent" />

      <div className="absolute inset-0 z-10 flex flex-col items-center justify-center px-10 pb-10 text-center sm:px-24 sm:pb-24">
        <p className={`text-xs font-semibold tracking-[0.14em] text-[#7be0a8] sm:text-sm ${reveal("delay-[1500ms]")}`}>
          THE ADMISSIONS GATE{startLabel ? ` · ${startLabel.toUpperCase()}` : ""}
        </p>
        <h1 className={`mt-4 font-serif text-[52px] font-normal leading-[0.92] tracking-tight [text-shadow:0_4px_40px_rgba(0,0,0,0.5)] sm:text-8xl lg:text-[112px] ${reveal("delay-[1650ms]")}`}>
          Your seat is
          <br />
          <em className="text-[#7be0a8]">waiting.</em>
        </h1>
        <p className={`mt-5 max-w-xl text-base leading-relaxed text-[#ece2f6] sm:text-lg ${reveal("delay-[1900ms]")}`}>
          {weeks ? `${weeks === 13 ? "Thirteen" : weeks} weeks` : "A season"} of live classes, honest questions and people who want you to win. Step through.
        </p>
        <div className={`mt-7 flex flex-wrap justify-center gap-3 ${reveal("delay-[2100ms]")}`}>
          <a href="#admission-pass" className="rounded-full bg-[#7be0a8] px-7 py-4 font-bold text-[#0d3b24] transition hover:bg-[#8ff0bb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Claim my seat
          </a>
          <a href={CURRICULUM_PDF} download className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-black/20 px-6 py-[14px] font-semibold backdrop-blur transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <Download className="size-4" aria-hidden="true" /> Download curriculum
          </a>
        </div>
      </div>

      <Door side="l" patternId={patternId} open={open} />
      <Door side="r" patternId={patternId} open={open} />
    </section>
  );
}
