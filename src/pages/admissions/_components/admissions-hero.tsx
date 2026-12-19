import { useEffect, useId, useState } from "react";
import { useReducedMotion } from "motion/react";
import { Download } from "lucide-react";
import { CURRICULUM_PDF } from "./curriculum-card.tsx";

const FACES = [101, 33, 115, 88, 102];
const SEEN = "sop-gate-opened";

type Props = { weeks: number | undefined; startLabel: string | undefined };

// One door leaf, covered in an adire-style pattern in campus purple and mint.
function Door({ side, patternId, open }: { side: "l" | "r"; patternId: string; open: boolean }) {
  const left = side === "l";
  return (
    <div
      aria-hidden="true"
      className={`absolute inset-y-0 z-20 w-[50.2%] overflow-hidden bg-[#2b1545] transition-transform duration-[2200ms] ease-[cubic-bezier(.65,0,.2,1)] ${
        left ? "left-0 origin-left border-r-2" : "right-0 origin-right border-l-2"
      } border-[#7be0a8] ${open ? (left ? "[transform:rotateY(-105deg)]" : "[transform:rotateY(105deg)]") : ""}`}
    >
      <svg className="absolute inset-0 size-full" preserveAspectRatio="none">
        <rect width="100%" height="100%" fill={`url(#${patternId})`} />
      </svg>
      <span className="absolute inset-5 rounded-[10px] border-2 border-[#7be0a8]/50" />
      <span className={`absolute top-1/2 h-24 w-3.5 -translate-y-1/2 rounded-full bg-[#7be0a8] ${left ? "right-6" : "left-6"}`} />
    </div>
  );
}

// The Admissions Gate welcome: two patterned doors swing open to reveal the invitation.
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
    <section className="relative isolate h-[600px] sm:h-[min(84vh,720px)] sm:min-h-[620px] overflow-hidden rounded-[28px] bg-[radial-gradient(ellipse_at_50%_62%,#3b1f5c_0%,#120a1c_70%)] text-white [perspective:1800px] dark:ring-1 dark:ring-white/10">
      <svg aria-hidden="true" className="absolute size-0">
        <defs>
          <pattern id={patternId} width="80" height="80" patternUnits="userSpaceOnUse">
            <circle cx="40" cy="40" r="24" fill="none" stroke="#7be0a8" strokeOpacity=".35" strokeWidth="2" />
            <circle cx="40" cy="40" r="12" fill="none" stroke="#7be0a8" strokeOpacity=".25" strokeWidth="2" />
            <circle cx="40" cy="40" r="3" fill="#7be0a8" fillOpacity=".45" />
            <path d="M0 0L16 16M80 0L64 16M0 80L16 64M80 80L64 64" stroke="#c9a7f0" strokeOpacity=".3" strokeWidth="2" />
          </pattern>
        </defs>
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center px-6 pb-32 text-center sm:pb-44">
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute left-1/2 top-[55%] size-[900px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(circle,rgba(123,224,168,0.28),rgba(123,224,168,0)_60%)] transition-opacity delay-1000 duration-[2000ms] ${open ? "opacity-100" : "opacity-0"}`}
        />
        <p className={`relative text-xs font-semibold tracking-[0.12em] text-[#7be0a8] sm:text-sm ${reveal("delay-[1600ms]")}`}>
          THE ADMISSIONS GATE{startLabel ? ` · ${startLabel.toUpperCase()}` : ""}
        </p>
        <h1 className={`relative mt-4 font-serif text-[52px] font-normal leading-[0.92] tracking-tight sm:text-8xl lg:text-[120px] ${reveal("delay-[1700ms]")}`}>
          Your seat is
          <br />
          <em className="text-[#7be0a8]">waiting.</em>
        </h1>
        <p className={`relative mt-5 max-w-xl text-base leading-relaxed text-[#e5d8f2] sm:text-lg ${reveal("delay-[2000ms]")}`}>
          {weeks ? `${weeks === 13 ? "Thirteen" : weeks} weeks` : "A season"} of live classes, honest questions and people who want you to win. Step through.
        </p>
        <div className={`relative mt-7 flex flex-wrap justify-center gap-3 ${reveal("delay-[2200ms]")}`}>
          <a href="#admission-pass" className="rounded-full bg-[#7be0a8] px-7 py-4 font-bold text-[#0d3b24] transition hover:bg-[#8ff0bb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            Claim my seat
          </a>
          <a href={CURRICULUM_PDF} download className="inline-flex items-center gap-2 rounded-full border border-white/35 px-6 py-[14px] font-semibold transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <Download className="size-4" aria-hidden="true" /> Download curriculum
          </a>
        </div>
      </div>

      <div aria-hidden="true" className={`absolute inset-x-0 -bottom-10 flex justify-center gap-3 sm:gap-4 ${reveal("delay-[2400ms]")}`}>
        {FACES.map((n, i) => (
          <img
            key={n}
            src={`/gallery/dope-2026/p${n}-sm.webp`}
            alt=""
            className={`h-32 w-24 rounded-[90px_90px_18px_18px] border-[3px] border-[#7be0a8]/50 object-cover sm:h-48 sm:w-36 ${i % 2 === 0 ? "translate-y-7" : ""} ${i === 0 || i === 4 ? "hidden sm:block" : ""}`}
          />
        ))}
      </div>

      <Door side="l" patternId={patternId} open={open} />
      <Door side="r" patternId={patternId} open={open} />
    </section>
  );
}
