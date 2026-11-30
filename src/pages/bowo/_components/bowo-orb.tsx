import { motion } from "motion/react";
import { cn } from "@/lib/utils.ts";

// The BOWO AI logo is white on black, so it is cropped to the symbol and blended (screen) onto the purple orb.
const LOGO_URL = "/brand/bowo-logo.png";

// The companion's face: a softly pulsing orb. "thinking" speeds the pulse up.
export default function BowoOrb({ size = "md", thinking = false }: { size?: "sm" | "md" | "lg"; thinking?: boolean }) {
  const box = size === "lg" ? "size-24" : size === "md" ? "size-10" : "size-8";
  return (
    <div className={cn("relative flex shrink-0 items-center justify-center", box)}>
      <motion.span
        aria-hidden
        className="absolute inset-0 rounded-full bg-gradient-to-br from-accent via-chart-1 to-primary opacity-60 blur-md"
        animate={{ scale: thinking ? [1, 1.35, 1] : [1, 1.15, 1] }}
        transition={{ duration: thinking ? 1.1 : 3.5, repeat: Infinity, ease: "easeInOut" }}
      />
      <span className="brand-surface relative flex size-full items-center justify-center rounded-full bg-gradient-to-br from-primary to-chart-1 text-primary-foreground shadow-lg ring-2 ring-accent/60">
        <span
          role="img"
          aria-label="BOWO AI"
          className="size-[70%] bg-no-repeat mix-blend-screen"
          style={{ backgroundImage: `url(${LOGO_URL})`, backgroundSize: "360%", backgroundPosition: "22.7% 50%" }}
        />
      </span>
    </div>
  );
}
