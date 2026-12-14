import { useEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils.ts";

// The website guide video. Each language is its own narrated video; the picker swaps between them.
const LANGS: { code: string; label: string; heading: string; sub: string }[] = [
  { code: "en", label: "English", heading: "See how the campus works", sub: "A short guide: how to join, and how to find your way around." },
  { code: "yo", label: "Yorùbá", heading: "Ẹ wo bí ogbà wa ṣe ń ṣiṣẹ́", sub: "Ìtọ́sọ́nà ìṣẹ́jú mẹ́ta: bí ẹ ṣe lè forúkọ sílẹ̀ àti bí ẹ ṣe lè rìn káàkiri." },
  { code: "ig", label: "Igbo", heading: "Lee otu kampọs anyị si arụ ọrụ", sub: "Nduzi nkeji atọ: otu esi debanye aha na otu esi mara ụzọ gị." },
  { code: "fr", label: "Français", heading: "Découvrez le campus", sub: "Un guide rapide : s'inscrire et se repérer." },
  { code: "es", label: "Español", heading: "Conoce el campus", sub: "Una guía rápida: cómo inscribirte y moverte por el campus." },
];

// The videos are served from the website itself, not from Convex storage.
const STATIC_VIDEOS = ["en", "fr", "es"].map((lang) => ({
  lang,
  url: `/media/tour/${lang}.mp4`,
  poster: `/media/tour/${lang}.jpg` as string | null,
}));
const useVideos = () => STATIC_VIDEOS;

function preferred(available: string[]) {
  try {
    const saved = localStorage.getItem("tourLang");
    if (saved && available.includes(saved)) return saved;
  } catch { /* storage may be blocked */ }
  const nav = typeof navigator !== "undefined" ? navigator.languages ?? [navigator.language] : [];
  for (const l of nav) {
    const code = l.slice(0, 2).toLowerCase();
    if (available.includes(code)) return code;
  }
  return available.includes("en") ? "en" : available[0];
}

export default function TourVideo({ className, compact = false, showHeading = true }: { className?: string; compact?: boolean; showHeading?: boolean }) {
  const videos = useVideos();
  const available = useMemo(() => videos?.map((v) => v.lang) ?? [], [videos]);
  const [lang, setLang] = useState<string | null>(null);
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (!lang && available.length) setLang(preferred(available));
  }, [available, lang]);

  if (!videos || videos.length === 0 || !lang) return null;
  const current = videos.find((v) => v.lang === lang) ?? videos[0];
  const copy = LANGS.find((l) => l.code === current.lang) ?? LANGS[0];

  const pick = (code: string) => {
    const wasPlaying = ref.current && !ref.current.paused;
    setLang(code);
    try { localStorage.setItem("tourLang", code); } catch { /* ignore */ }
    if (wasPlaying) setTimeout(() => ref.current?.play().catch(() => {}), 50);
  };

  return (
    <div className={cn("space-y-4", className)}>
      {showHeading && (
        <div className={cn("flex flex-col gap-1", !compact && "sm:text-center")} lang={current.lang}>
          <h2 className={cn("text-balance font-semibold", compact ? "text-xl" : "text-3xl sm:text-4xl")}>{copy.heading}</h2>
          <p className="text-sm text-muted-foreground">{copy.sub}</p>
        </div>
      )}
      <div role="group" aria-label="Video language" className={cn("flex flex-wrap gap-2", !compact && showHeading && "sm:justify-center")}>
        {LANGS.filter((l) => available.includes(l.code)).map((l) => (
          <button
            key={l.code}
            type="button"
            lang={l.code}
            onClick={() => pick(l.code)}
            aria-pressed={l.code === current.lang}
            className={cn(
              "cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
              l.code === current.lang ? "border-primary bg-primary text-primary-foreground" : "border-foreground/15 bg-card hover:bg-secondary",
            )}
          >
            {l.label}
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-2xl border border-foreground/10 bg-black shadow-[0_20px_50px_-24px_rgb(40_10_60/0.5)]">
        <video
          key={current.lang}
          ref={ref}
          src={current.url}
          poster={current.poster ?? undefined}
          controls
          playsInline
          preload="none"
          className="aspect-video w-full"
          aria-label={`${copy.heading} (${copy.label})`}
        />
      </div>
    </div>
  );
}

// Home page band: only shown once the videos exist.
export function TourSection() {
  const videos = useVideos();
  if (!videos || videos.length === 0) return null;
  return (
    <section id="guide" className="relative isolate scroll-mt-4 overflow-hidden bg-background py-16 sm:py-20">
      <div className="mx-auto max-w-4xl px-4">
        <TourVideo />
      </div>
    </section>
  );
}
