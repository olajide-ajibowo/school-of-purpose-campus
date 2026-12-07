import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import gallery from "../../../content/gallery/dope-2026.json";
import sizes from "../../../public/gallery/dope-2026/sizes.json";

type Photo = { id: string; chapter: string; alt: string };
const DIR = "/gallery/dope-2026";
const dims = sizes as Record<string, { w: number; h: number }>;

const CHAPTERS: { name: string; line: string }[] = [
  { name: "Arrival", line: "Names on a list, then faces at the door." },
  { name: "Worship", line: "The room was listening before a word was preached." },
  { name: "The Word", line: "Everybody is born pregnant with something." },
  { name: "The Room", line: "They came with questions and stayed for answers." },
  { name: "Ministry", line: "Hands laid, prayers prayed, lives turned." },
  { name: "Family", line: "We came as guests and left as one people." },
];

const WALL = [
  ["p70", "p113", "p27", "p118", "p55", "p101"],
  ["p97", "p107", "p25", "p50", "p63", "p115"],
  ["p54", "p88", "p102", "p33", "p71", "p108"],
];

function Img({ p, eager, className, big }: { p: Photo; eager?: boolean; className?: string; big?: boolean }) {
  const d = dims[p.id];
  return (
    <img
      src={`${DIR}/${p.id}${big ? "" : "-sm"}.webp`}
      width={d?.w}
      height={d?.h}
      alt={p.alt}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      className={className}
    />
  );
}

export default function DopePage() {
  const photos = gallery.photos as Photo[];
  const byId = useMemo(() => Object.fromEntries(photos.map((p) => [p.id, p])), [photos]);
  const ordered = useMemo(() => CHAPTERS.flatMap((c) => photos.filter((p) => p.chapter === c.name)), [photos]);
  const [open, setOpen] = useState<number | null>(null);
  const go = useCallback((s: number) => setOpen((i) => (i === null ? i : (i + s + ordered.length) % ordered.length)), [ordered.length]);
  const [touchX, setTouchX] = useState<number | null>(null);

  useEffect(() => {
    if (open === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(null);
      if (e.key === "ArrowRight") go(1);
      if (e.key === "ArrowLeft") go(-1);
    };
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open, go]);

  const openPhoto = (p: Photo) => setOpen(ordered.findIndex((x) => x.id === p.id));

  return (
    <div className="min-h-screen bg-background text-foreground">
      <style>{`
        @keyframes dope-up { from { transform: translateY(0) } to { transform: translateY(-50%) } }
        @keyframes dope-down { from { transform: translateY(-50%) } to { transform: translateY(0) } }
        .dope-col { animation: dope-up 60s linear infinite; }
        .dope-col.rev { animation-name: dope-down; }
        @media (prefers-reduced-motion: reduce) { .dope-col { animation: none; } }
      `}</style>

      {/* Opening: a moving wall of the night */}
      <header className="relative isolate h-[100svh] min-h-[560px] overflow-hidden bg-primary">
        <div className="absolute -inset-x-24 -inset-y-40 -z-10 grid rotate-[-8deg] grid-cols-3 gap-3 opacity-90 sm:-inset-x-10 sm:gap-4" aria-hidden="true">
          {WALL.map((col, c) => (
            <div key={c} className={`dope-col flex flex-col gap-3 sm:gap-4 ${c === 1 ? "rev" : ""}`} style={{ animationDuration: `${55 + c * 12}s` }}>
              {[...col, ...col].map((id, i) => (
                <Img key={i} p={byId[id]} eager={i < 3} className="aspect-[3/4] w-full rounded-2xl object-cover" />
              ))}
            </div>
          ))}
        </div>
        <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_center,color-mix(in_oklch,var(--primary)_55%,transparent)_0%,color-mix(in_oklch,var(--primary)_92%,black)_75%)]" />

        <Link to="/" className="absolute left-5 top-5 font-serif text-lg font-semibold text-white/90 hover:text-white sm:left-8">School of Purpose</Link>

        <div className="flex h-full flex-col items-center justify-center px-6 text-center text-white">
          <span className="rounded-full bg-accent px-4 py-1.5 text-sm font-semibold text-accent-foreground">Our annual conference</span>
          <h1 className="mt-6 font-serif text-[30vw] font-extrabold leading-[0.78] tracking-tight drop-shadow-[0_8px_40px_rgba(0,0,0,0.45)] sm:text-[12rem] lg:text-[15rem]">DOPE</h1>
          <p className="mt-5 font-serif text-2xl sm:text-4xl">Discovery of Purpose Conference</p>
          <p className="mt-2 text-white/80">31 January 2026, Lagos</p>
          <a href="#night" className="mt-9 rounded-full bg-white px-7 py-3.5 font-semibold text-primary shadow-xl hover:bg-accent hover:text-accent-foreground">Relive the night</a>
        </div>
      </header>

      {/* The night, chapter by chapter */}
      <main id="night" className="mx-auto max-w-6xl px-3 pb-10 pt-16 sm:px-6 sm:pt-24">
        {CHAPTERS.map((c) => {
          const list = photos.filter((p) => p.chapter === c.name);
          if (!list.length) return null;
          const [lead, ...rest] = list;
          return (
            <section key={c.name} className="mb-20 sm:mb-28">
              <div className="mb-6 px-2 sm:mb-8">
                <h2 className="font-serif text-5xl font-bold text-primary sm:text-7xl">{c.name}</h2>
                <p className="mt-2 font-serif text-lg italic text-muted-foreground sm:text-xl">{c.line}</p>
              </div>
              <button onClick={() => openPhoto(lead)} className="group block w-full overflow-hidden rounded-3xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring" aria-label={`Open photo: ${lead.alt}`}>
                <Img p={lead} big className="aspect-[4/5] w-full object-cover transition duration-700 group-hover:scale-[1.03] sm:aspect-[16/9]" />
              </button>
              {rest.length > 0 && (
                <div className="mt-3 columns-2 gap-3 sm:mt-4 sm:columns-3 sm:gap-4 [&>*]:mb-3 sm:[&>*]:mb-4">
                  {rest.map((p) => (
                    <button key={p.id} onClick={() => openPhoto(p)} className="group block w-full break-inside-avoid overflow-hidden rounded-2xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring" aria-label={`Open photo: ${p.alt}`}>
                      <Img p={p} className="h-auto w-full transition duration-700 group-hover:scale-[1.04]" />
                    </button>
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </main>

      <footer className="bg-primary px-6 py-20 text-center text-primary-foreground">
        <p className="font-serif text-4xl font-bold sm:text-6xl">See you at DOPE 2027.</p>
        <p className="mx-auto mt-4 max-w-md text-primary-foreground/80">Begin your own discovery now. The Purpose Programme is free, and the next cohort starts in January.</p>
        <Link to="/admissions" className="mt-8 inline-block rounded-full bg-accent px-7 py-3.5 font-semibold text-accent-foreground hover:opacity-90">Apply to the Purpose Programme</Link>
        <p className="mt-12 text-xs text-primary-foreground/60">Photographs by {gallery.photographer}</p>
      </footer>

      {open !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Photo viewer"
          className="fixed inset-0 z-[70] flex flex-col bg-black/95"
          onTouchStart={(e) => setTouchX(e.touches[0].clientX)}
          onTouchEnd={(e) => {
            if (touchX === null) return;
            const dx = e.changedTouches[0].clientX - touchX;
            if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            setTouchX(null);
          }}
        >
          <div className="flex items-center justify-between px-4 py-3 text-sm text-white/80">
            <span>{open + 1} of {ordered.length}, {ordered[open].chapter}</span>
            <button onClick={() => setOpen(null)} className="rounded-full px-3 py-1 hover:bg-white/10" autoFocus>Close</button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-2 pb-4">
            <img key={ordered[open].id} src={`${DIR}/${ordered[open].id}.webp`} alt={ordered[open].alt} className="max-h-full max-w-full object-contain" />
            <button onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20 sm:block">‹</button>
            <button onClick={() => go(1)} aria-label="Next photo" className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20 sm:block">›</button>
          </div>
        </div>
      )}
    </div>
  );
}
