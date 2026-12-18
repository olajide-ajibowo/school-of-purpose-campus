import { cn } from "@/lib/utils.ts";
import { ROLES, type Role } from "../_lib/roles.ts";

// Back rows are small and far away, front rows large and close.
const ROWS = [9, 11, 13, 13, 15];
export const seatLabel = (id: Role["id"]) => `Row ${"ABCDE"[EMPTY[id][0]]}, Seat ${EMPTY[id][1] + 1}`;

// Where each empty seat sits: [row, seat index]
export const EMPTY: Record<Role["id"], [number, number]> = { community: [2, 3], media: [3, 9], chapel: [4, 6] };

function Seat({ className, size }: { className?: string; size?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} style={size ? { width: size, height: size } : undefined} aria-hidden>
      <path d="M8 6a6 6 0 0 1 6-6h12a6 6 0 0 1 6 6v18H8z" fill="currentColor" />
      <rect x="4" y="22" width="32" height="10" rx="4" fill="currentColor" opacity="0.85" />
      <rect x="2" y="16" width="5" height="18" rx="2.5" fill="currentColor" opacity="0.7" />
      <rect x="33" y="16" width="5" height="18" rx="2.5" fill="currentColor" opacity="0.7" />
    </svg>
  );
}

export default function SeatHall({ selected, onPick }: { selected: Role["id"] | null; onPick: (r: Role) => void }) {
  return (
    <div className="flex flex-col items-center gap-[1.2vw] sm:gap-2" style={{ perspective: "800px" }}>
      {ROWS.map((count, row) => {
        const size = `clamp(${12 + row * 2}px, ${3.4 + row * 0.55}vw, ${26 + row * 7}px)`;
        return (
          <div key={row} className="flex gap-[0.6vw] sm:gap-1.5" style={{ opacity: 0.55 + row * 0.11 }}>
            {Array.from({ length: count }, (_, i) => {
              const role = ROLES.find((r) => EMPTY[r.id][0] === row && EMPTY[r.id][1] === i);
              if (!role) return <Seat key={i} className="text-sidebar-foreground/20" size={size} />;
              const on = selected === role.id;
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onPick(role)}
                  aria-label={`Empty seat: ${role.title}`}
                  aria-pressed={on}
                  className="group relative grid place-items-center rounded-lg focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-accent/50"
                  style={{ width: size, height: size }}
                >
                  <span aria-hidden className={cn("absolute inset-[-40%] rounded-full bg-accent blur-xl transition-opacity", on ? "opacity-70" : "animate-pulse opacity-40 group-hover:opacity-70")} />
                  <Seat className={cn("relative size-full transition-transform group-hover:-translate-y-1", on ? "text-accent" : "text-accent/90")} />
                  <span className={cn(
                    "pointer-events-none absolute -top-9 left-1/2 hidden -translate-x-1/2 items-center gap-1.5 whitespace-nowrap rounded-full bg-background px-3 py-1 text-xs font-medium text-foreground shadow-lg sm:inline-flex",
                    on ? "opacity-100" : "opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100",
                  )}>
                    <role.icon className="size-3.5 text-primary" />{role.short}
                  </span>
                </button>
              );
            })}
          </div>
        );
      })}
      <div className="mt-3 h-1.5 w-[70%] rounded-full bg-sidebar-foreground/10" aria-hidden />
    </div>
  );
}
