import { cn } from "@/lib/utils.ts";

type RibbonTone = "open" | "filling" | "full" | "milestone";

const TONES: Record<RibbonTone, string> = {
  open: "from-emerald-400 to-teal-500 text-emerald-950",
  filling: "from-amber-300 to-orange-400 text-amber-950",
  full: "from-rose-400 to-red-500 text-white",
  milestone: "from-fuchsia-400 to-violet-500 text-white",
};

// Diagonal corner banner. The parent card must be `relative overflow-hidden`.
export default function Ribbon({
  label,
  tone = "open",
  className,
}: {
  label: string;
  tone?: RibbonTone;
  className?: string;
}) {
  return (
    <div className={cn("pointer-events-none absolute right-0 top-0 size-28 overflow-hidden", className)}>
      <span
        className={cn(
          "absolute right-[-38px] top-[18px] w-36 rotate-45 bg-gradient-to-r py-1 text-center text-[10px] font-bold uppercase tracking-[0.14em] shadow-[0_4px_12px_-2px_rgb(0_0_0/0.35)]",
          TONES[tone],
        )}
      >
        {label}
      </span>
    </div>
  );
}
