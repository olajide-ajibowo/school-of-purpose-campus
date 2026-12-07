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

  // Film reel: one full-width frame, then a pair, repeating.
  const rows: Photo[][] = [];
  for (let i = 0; i < ordered.length; ) {
    const single = rows.length % 2 === 0;
    rows.push(ordered.slice(i, i + (single ? 1 : 2)));
    i += single ? 1 : 2;
  }
  let lastChapter = "";

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <Link to="/" className="font-serif text-lg font-semibold text-primary">School of Purpose</Link>
        <Link to="/admissions" className="rounded-full bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:opacity-90">Apply now</Link>
      </nav>

      <header className="px-2 sm:px-4">
        <button onClick={() => setOpen(0)} className="relative block w-full overflow-hidden rounded-[var(--radius-xl)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring" aria-label="Open the photos">
          <Img p={cover} eager className="aspect-[4/5] w-full object-cover object-[55%_35%] sm:aspect-auto sm:h-[78vh]" />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/75 to-transparent px-5 pb-6 pt-24 text-left text-white sm:px-10 sm:pb-10">
            <p className="font-serif text-6xl font-extrabold leading-none sm:text-8xl">DOPE 2026</p>
            <p className="mt-2 text-base text-white/85 sm:text-lg">Discovery of Purpose Conference, 31 January, Lagos</p>
          </div>
        </button>
      </header>

      <main className="space-y-2 px-2 pt-2 sm:space-y-4 sm:px-4 sm:pt-4">
        {rows.map((row, r) => {
          const chapter = row[0].chapter !== lastChapter ? row[0].chapter : null;
          lastChapter = row[row.length - 1].chapter;
          return (
            <div key={r}>
              {chapter && (
                <div className="flex justify-center py-6 sm:py-10">
                  <span className="rounded-full bg-secondary px-5 py-2 font-serif text-xl text-secondary-foreground sm:text-2xl">{chapter}</span>
                </div>
              )}
              <div className={row.length === 2 ? "grid grid-cols-2 gap-2 sm:gap-4" : ""}>
                {row.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setOpen(indexOf(p))}
                    className="block w-full overflow-hidden rounded-[var(--radius-lg)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring"
                    aria-label={`Open photo: ${p.alt}`}
                  >
                    <Img p={p} className={row.length === 2 ? "aspect-[4/5] w-full object-cover" : "max-h-[85vh] w-full object-cover"} />
                  </button>
                ))}
              </div>
            </div>
          );
        })}
      </main>

      <footer className="mx-auto max-w-2xl px-5 py-20 text-center">
        <p className="font-serif text-3xl text-primary sm:text-4xl">See you at the next DOPE.</p>
        <p className="mt-3 text-muted-foreground">Start your own discovery now. The Purpose Programme is free.</p>
        <Link to="/admissions" className="mt-7 inline-block rounded-full bg-primary px-6 py-3 font-semibold text-primary-foreground hover:opacity-90">Apply to the Purpose Programme</Link>
        <p className="mt-10 text-xs text-muted-foreground">Photographs by {gallery.photographer}</p>
      </footer>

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
