import { Link } from "react-router-dom";
import { cn } from "@/lib/utils.ts";

export default function Brand({ className, compact }: { className?: string; compact?: boolean }) {
  return (
    <Link to="/" className={cn("flex min-w-0 items-center gap-2 sm:gap-2.5", className)}>
      {/* Decorative: the visible name already labels this link. */}
      <img src="/logo.png" alt="" width={36} height={36} className="size-9 shrink-0 rounded-full" />
      <span className="min-w-0 font-serif text-sm font-semibold leading-tight tracking-tight sm:text-lg">
        <span className="block whitespace-nowrap">School of Purpose</span>
        <span className={cn("block font-sans text-[10px] font-semibold uppercase tracking-[0.22em] opacity-60", compact && "hidden sm:block")}>
          Virtual Campus
        </span>
      </span>
    </Link>
  );
}
