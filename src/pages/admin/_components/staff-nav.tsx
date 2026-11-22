import { cn } from "@/lib/utils.ts";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import type { SectionGroup, SectionId } from "../_lib/sections.ts";

type Props = { groups: SectionGroup[]; active: SectionId; onChange: (id: SectionId) => void };

// Desktop: a grouped side menu. Phone: one compact picker, so the content starts right away.
export default function StaffNav({ groups, active, onChange }: Props) {
  return (
    <>
      <div className="lg:hidden">
        <Select value={active} onValueChange={(v) => onChange(v as SectionId)}>
          <SelectTrigger className="h-12 w-full cursor-pointer bg-card text-base" aria-label="Staff section">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {groups.map((g) => (
              <SelectGroup key={g.label}>
                <SelectLabel>{g.label}</SelectLabel>
                {g.sections.map(({ id, label, icon: Icon }) => (
                  <SelectItem key={id} value={id}>
                    <Icon className="size-4 text-primary" /> {label}
                  </SelectItem>
                ))}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
      </div>

      <nav aria-label="Staff sections" className="sticky top-24 hidden space-y-5 lg:block">
        {groups.map((g) => (
          <div key={g.label} className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-[0.14em] text-muted-foreground">{g.label}</p>
            {g.sections.map(({ id, label, icon: Icon }) => {
              const isActive = id === active;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onChange(id)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                    isActive ? "bg-primary text-primary-foreground shadow-sm" : "text-foreground/80 hover:bg-muted hover:text-foreground",
                  )}
                >
                  <Icon className={cn("size-4 shrink-0", isActive ? "text-primary-foreground" : "text-primary")} />
                  <span className="truncate">{label}</span>
                </button>
              );
            })}
          </div>
        ))}
      </nav>
    </>
  );
}
