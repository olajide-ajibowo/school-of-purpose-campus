import { useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { PlayCircle } from "lucide-react";

// The full narrated video tour of the campus, filmed on the real site. Served from the website itself.
// Chapters jump straight to that part of the video.
const CHAPTERS: { at: number; title: string }[] = [
  { at: 0, title: "Welcome" },
  { at: 15, title: "Joining the School" },
  { at: 63, title: "Your admission" },
  { at: 81, title: "Your Dashboard" },
  { at: 149, title: "Learn" },
  { at: 216, title: "Lecture Hall" },
  { at: 244, title: "Exams and assessments" },
  { at: 260, title: "Blueprint Studio" },
  { at: 292, title: "BOWO AI" },
  { at: 333, title: "Library" },
  { at: 358, title: "Campus life" },
  { at: 422, title: "Progress and graduation" },
  { at: 478, title: "Settings and help" },
];
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

export default function CampusTourVideo() {
  const ref = useRef<HTMLVideoElement>(null);
  const box = useRef<HTMLElement>(null);
  const { hash } = useLocation();
  // Opened from the Dashboard card (/help#campus-tour): bring the video into view.
  useEffect(() => {
    if (hash === "#campus-tour") requestAnimationFrame(() => box.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, [hash]);
  const jump = (t: number) => {
    const v = ref.current;
    if (!v) return;
    v.currentTime = t;
    void v.play().catch(() => {});
    v.scrollIntoView({ behavior: "smooth", block: "center" });
  };
  return (
    <section id="campus-tour" ref={box} className="scroll-mt-24 space-y-3 rounded-2xl border bg-card p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <PlayCircle className="mt-0.5 size-6 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <h2 className="text-xl font-semibold">Full video tour of the campus</h2>
          <p className="text-sm text-muted-foreground">A step-by-step walk through every part of the website, from joining to graduation. About 9 minutes. Tap a chapter to jump to it.</p>
        </div>
      </div>
      <video ref={ref} src="/media/campus-tour/campus-tour.mp4" poster="/media/campus-tour/poster.jpg" controls playsInline preload="metadata" className="aspect-video w-full rounded-xl bg-black" />
      <ol className="grid gap-1.5 sm:grid-cols-2">
        {CHAPTERS.map((c, i) => (
          <li key={c.at}>
            <button type="button" onClick={() => jump(c.at)} className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm hover:bg-muted">
              <span className="w-10 shrink-0 font-mono text-xs text-muted-foreground">{clock(c.at)}</span>
              <span>{i === 0 ? c.title : `${i}. ${c.title}`}</span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}
