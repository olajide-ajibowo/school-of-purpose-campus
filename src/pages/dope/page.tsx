import { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import gallery from "../../../content/gallery/dope-2026.json";
import sizes from "../../../public/gallery/dope-2026/sizes.json";

type Photo = { id: string; chapter: string; alt: string };
const DIR = "/gallery/dope-2026";
const dims = sizes as Record<string, { w: number; h: number }>;

const CHAPTERS: { name: string; line: string }[] = [
  { name: "Arrival", line: "Names on a list. Then faces at the door." },
  { name: "Worship", line: "Before a word was preached, the room was already listening." },
  { name: "The Word", line: "Everybody is born pregnant with something. This night was about finding it." },
  { name: "The Room", line: "Young people who came with questions and stayed for answers." },
  { name: "Ministry", line: "Hands laid, prayers prayed, lives turned toward purpose." },
  { name: "Family", line: "We came as guests. We left as one people." },
];

function Img({ p, eager, className }: { p: Photo; eager?: boolean; className?: string }) {
  const d = dims[p.id];
  return (
    <img
      src={`${DIR}/${p.id}-sm.webp`}
      srcSet={`${DIR}/${p.id}-sm.webp 720w, ${DIR}/${p.id}.webp 1800w`}
      sizes="(min-width: 1024px) 45vw, 100vw"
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
  const cover = photos.find((p) => p.id === gallery.cover) ?? photos[0];
  const ordered = useMemo(
    () => CHAPTERS.flatMap((c) => photos.filter((p) => p.chapter === c.name && p.id !== cover.id)),
    [photos, cover.id],
  );
  const all = useMemo(() => [cover, ...ordered], [cover, ordered]);
  const [open, setOpen] = useState<number | null>(null);

  const go = useCallback((step: number) => setOpen((i) => (i === null ? i : (i + step + all.length) % all.length)), [all.length]);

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

  const [touchX, setTouchX] = useState<number | null>(null);
  const indexOf = (p: Photo) => all.findIndex((x) => x.id === p.id);

  return (
    <div className="min-h-screen bg-[#140b1f] text-[#f6efe2] selection:bg-[#e3b45a] selection:text-[#140b1f]">
      {/* Hero */}
      <header className="relative isolate flex min-h-[92vh] flex-col justify-end overflow-hidden">
        <Img p={cover} eager className="absolute inset-0 -z-10 h-full w-full object-cover object-[50%_30%]" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#140b1f] via-[#140b1f]/55 to-[#140b1f]/10" />
        <nav className="absolute left-0 right-0 top-0 flex items-center justify-between px-5 py-5 text-sm sm:px-10">
          <Link to="/" className="font-serif text-base text-[#f6efe2]/90 hover:text-white">School of Purpose</Link>
          <Link to="/admissions" className="rounded-full border border-[#e3b45a]/60 px-4 py-1.5 text-[#e3b45a] hover:bg-[#e3b45a] hover:text-[#140b1f]">Join the next cohort</Link>
        </nav>
        <div className="px-5 pb-14 sm:px-10 sm:pb-20">
          <p className="mb-3 text-sm text-[#e3b45a]">31 January 2026, Lagos</p>
          <h1 className="font-serif text-[22vw] font-extrabold leading-[0.8] tracking-tight sm:text-[16vw] lg:text-[13rem]">DOPE</h1>
          <p className="mt-4 max-w-xl font-serif text-2xl leading-snug sm:text-3xl">Discovery of Purpose Conference</p>
          <p className="mt-3 max-w-lg text-[#f6efe2]/75">
            Once a year, the School of Purpose opens its doors for one night of worship, teaching and prayer, built around one question: why are you here?
          </p>
          <button onClick={() => setOpen(0)} className="mt-7 rounded-full bg-[#e3b45a] px-6 py-3 font-semibold text-[#140b1f] hover:bg-[#f0c877] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e3b45a]">
            View all {all.length} photos
          </button>
        </div>
      </header>

      {/* Chapters */}
      <main className="mx-auto max-w-7xl px-5 sm:px-10">
        {CHAPTERS.map((c) => {
          const list = photos.filter((p) => p.chapter === c.name && p.id !== cover.id);
          if (!list.length) return null;
          return (
            <section key={c.name} className="grid gap-6 border-t border-[#f6efe2]/10 py-14 lg:grid-cols-[16rem_1fr] lg:gap-12 lg:py-20">
              <div className="lg:sticky lg:top-10 lg:self-start">
                <h2 className="font-serif text-4xl text-[#e3b45a]">{c.name}</h2>
                <p className="mt-3 max-w-xs font-serif text-lg italic leading-relaxed text-[#f6efe2]/80">{c.line}</p>
              </div>
              <div className="columns-1 gap-3 sm:columns-2 [&>*]:mb-3">
                {list.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setOpen(indexOf(p))}
                    className="group block w-full break-inside-avoid overflow-hidden rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#e3b45a]"
                    aria-label={`Open photo: ${p.alt}`}
                  >
                    <Img p={p} className="h-auto w-full transition duration-500 group-hover:scale-[1.03]" />
                  </button>
                ))}
              </div>
            </section>
          );
        })}

        <section className="border-t border-[#f6efe2]/10 py-20 text-center">
          <p className="font-serif text-3xl sm:text-5xl">The next DOPE is coming.</p>
          <p className="mx-auto mt-4 max-w-md text-[#f6efe2]/75">Start your own discovery now. The Purpose Programme is free, and the next cohort begins in January.</p>
          <Link to="/admissions" className="mt-8 inline-block rounded-full bg-[#e3b45a] px-6 py-3 font-semibold text-[#140b1f] hover:bg-[#f0c877]">Apply to the Purpose Programme</Link>
          <p className="mt-12 text-xs text-[#f6efe2]/50">Photographs by {gallery.photographer}</p>
        </section>
      </main>

      {/* Lightbox */}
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
            <span>{open + 1} of {all.length} · {all[open].chapter}</span>
            <button onClick={() => setOpen(null)} className="rounded-full px-3 py-1 hover:bg-white/10" autoFocus>Close</button>
          </div>
          <div className="relative flex flex-1 items-center justify-center px-2 pb-4">
            <img key={all[open].id} src={`${DIR}/${all[open].id}.webp`} alt={all[open].alt} className="max-h-full max-w-full object-contain" />
            <button onClick={() => go(-1)} aria-label="Previous photo" className="absolute left-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20 sm:block">‹</button>
            <button onClick={() => go(1)} aria-label="Next photo" className="absolute right-2 top-1/2 hidden -translate-y-1/2 rounded-full bg-white/10 px-4 py-3 text-2xl text-white hover:bg-white/20 sm:block">›</button>
          </div>
          <p className="px-4 pb-5 text-center text-sm text-white/70">{all[open].alt}</p>
        </div>
      )}
    </div>
  );
}
