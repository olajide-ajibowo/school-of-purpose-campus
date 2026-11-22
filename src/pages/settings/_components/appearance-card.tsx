import { Monitor, Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { THEME_OPTIONS } from "@/lib/theme-options.ts";
import { cn } from "@/lib/utils.ts";

const ICONS = { light: Sun, dark: Moon, system: Monitor } as const;

// Settings card for choosing light, dark or the device's own setting.
export default function AppearanceCard({ className }: { className?: string }) {
  const { theme = "system", setTheme } = useTheme();
  return (
    <section aria-labelledby="appearance-title" className={cn("space-y-3", className)}>
      <div>
        <h2 id="appearance-title" className="text-lg font-semibold">Appearance</h2>
        <p className="text-sm text-muted-foreground">Choose how the campus looks on this device.</p>
      </div>
      <div role="radiogroup" aria-label="Appearance" className="grid grid-cols-3 gap-2">
        {THEME_OPTIONS.map(({ value, label }) => {
          const Icon = ICONS[value];
          const active = theme === value;
          return (
            <button
              key={value}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setTheme(value)}
              className={cn(
                "flex cursor-pointer flex-col items-center gap-1.5 rounded-xl border p-3 text-center text-xs font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring sm:text-sm",
                active ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-5" aria-hidden="true" />
              {label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
