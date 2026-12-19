import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useReducedMotion } from "motion/react";
import { ArrowLeft, ArrowRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils.ts";

type Feature = { icon: LucideIcon; title: string; text: string; to: string };

// Card colours cycle through the campus palette so neighbouring cards never match.
const SKINS = [
  "bg-sidebar text-sidebar-foreground",
  "bg-accent text-accent-foreground",
  "bg-card text-card-foreground border",
  "bg-primary text-primary-foreground",
];

// A fanned hand of feature cards. The top card moves to the back every few seconds;
// people can swipe, use the arrows, or tap a dot. Tapping the top card opens that feature.
export default function FeatureDeck({ features }: { features: Feature[] }) {
  const n = features.length;
  const [top, setTop] = useState(0);
  const [paused, setPaused] = useState(false);
  const [drag, setDrag] = useState(0);
  const start = useRef<number | null>(null);
  const [dragging, setDragging] = useState(false);
  const reduce = useReducedMotion();

  const go = (d: number) => setTop((t) => (t + d + n) % n);

  useEffect(() => {
    if (paused || reduce) return;
    const id = window.setInterval(() => go(1), 3200);
    return () => window.clearInterval(id);
  });

  const onDown = (e: React.PointerEvent) => { start.current = e.clientX; setDragging(true); setPaused(true); };
  const onMove = (e: React.PointerEvent) => { if (start.current !== null) setDrag(e.clientX - start.current); };
  const onUp = () => {
    if (Math.abs(drag) > 60) go(drag < 0 ? 1 : -1);
    start.current = null;
    setDragging(false);
    setDrag(0);
  };

  return (
    <div className="flex flex-col items-center gap-6" onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)}>
      <div
        className="relative h-[22rem] w-full max-w-md touch-pan-y select-none sm:h-[24rem]"
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
        aria-roledescription="carousel"
        aria-label="What the School gives you"
      >
        {features.map((f, i) => {
          const pos = (i - top + n) % n;
          const visible = pos < 4;
          const isTop = pos === 0;
          const x = isTop ? drag : pos * 14 - 14;
          const rot = isTop ? drag / 18 : pos * 5 - 3;
          return (
            <Link
              key={f.title}
              to={f.to}
              tabIndex={isTop ? 0 : -1}
              aria-hidden={!isTop}
              draggable={false}
              onClick={(e) => { if (Math.abs(drag) > 5) e.preventDefault(); }}
              className={cn(
                "absolute inset-x-6 top-0 mx-auto flex h-[19rem] max-w-xs flex-col rounded-[1.75rem] p-7 shadow-[0_20px_40px_-20px_rgb(40_10_80/0.45)] outline-none focus-visible:ring-4 focus-visible:ring-ring/50 sm:h-[21rem]",
                SKINS[i % SKINS.length],
                !dragging && "transition-[transform,opacity] duration-700 ease-[cubic-bezier(.2,.8,.2,1)]",
              )}
              style={{
                transform: `translateX(${x}px) translateY(${isTop ? 0 : pos * 10}px) rotate(${rot}deg) scale(${1 - pos * 0.04})`,
                zIndex: n - pos,
                opacity: visible ? 1 : 0,
              }}
            >
              <span className="grid size-14 place-items-center rounded-2xl bg-current/10"><f.icon className="size-7" /></span>
              <span className="mt-auto font-serif text-3xl font-semibold leading-tight">{f.title}</span>
              <span className="mt-2 opacity-80">{f.text}</span>
              <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium">Open<ArrowRight className="size-4" /></span>
            </Link>
          );
        })}
      </div>

      <div className="flex items-center gap-4">
        <button type="button" onClick={() => { setPaused(true); go(-1); }} aria-label="Previous" className="grid size-10 place-items-center rounded-full border bg-background hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><ArrowLeft className="size-4" /></button>
        <div className="flex gap-1.5">
          {features.map((f, i) => (
            <button
              key={f.title}
              type="button"
              aria-label={f.title}
              aria-current={i === top}
              onClick={() => { setPaused(true); setTop(i); }}
              className={cn("h-2 rounded-full transition-all", i === top ? "w-6 bg-primary" : "w-2 bg-primary/25 hover:bg-primary/50")}
            />
          ))}
        </div>
        <button type="button" onClick={() => { setPaused(true); go(1); }} aria-label="Next" className="grid size-10 place-items-center rounded-full border bg-background hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"><ArrowRight className="size-4" /></button>
      </div>
    </div>
  );
}
