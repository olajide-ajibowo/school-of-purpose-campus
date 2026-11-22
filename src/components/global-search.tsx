import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useQuery } from "convex/react";
import {
  BookOpen,
  CalendarDays,
  ClipboardCheck,
  Clock,
  HandHeart,
  LayoutDashboard,
  Library,
  MessagesSquare,
  PenLine,
  Search,
  Sparkles,
  type LucideIcon,
} from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { SearchHit } from "@/convex/search/global.ts";
import { useDebounce } from "@/hooks/use-debounce.ts";
import { useRecentSearches } from "@/hooks/use-recent-searches.ts";
import { Spinner } from "@/components/ui/spinner.tsx";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from "@/components/ui/command.tsx";

const GROUPS: { kind: SearchHit["kind"]; label: string; icon: LucideIcon }[] = [
  { kind: "course", label: "Courses", icon: BookOpen },
  { kind: "resource", label: "Library", icon: Library },
  { kind: "teaching", label: "Teachings and devotions", icon: HandHeart },
  { kind: "class", label: "Classes", icon: CalendarDays },
  { kind: "post", label: "Student Square", icon: MessagesSquare },
];

const QUICK_LINKS: { to: string; label: string; icon: LucideIcon }[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/learn", label: "My courses", icon: BookOpen },
  { to: "/classes", label: "Class schedule", icon: CalendarDays },
  { to: "/assessments", label: "Exams", icon: ClipboardCheck },
  { to: "/library", label: "Library", icon: Library },
  { to: "/campus/chapel", label: "Chapel devotions", icon: HandHeart },
  { to: "/blueprint", label: "Purpose Blueprint", icon: PenLine },
  { to: "/bowo", label: "BOWO AI", icon: Sparkles },
];

const subtitleFor = (hit: SearchHit): string =>
  hit.kind === "class"
    ? new Date(hit.subtitle).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })
    : hit.subtitle;

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform);

export default function GlobalSearch() {
  const [open, setOpen] = useState(false);
  const [term, setTerm] = useState("");
  const [debounced] = useDebounce(term.trim(), 250);
  const { recent, add, clear } = useRecentSearches();
  const navigate = useNavigate();
  const searching = debounced.length >= 2;
  // Skip while closed so no subscription runs in the background.
  const hits = useQuery(api.search.global.all, open && searching ? { term: debounced } : "skip");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const go = (to: string) => {
    if (searching) add(debounced);
    setOpen(false);
    setTerm("");
    navigate(to);
  };

  const loading = searching && (hits === undefined || term.trim() !== debounced);

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Search the campus"
        className="flex h-9 cursor-pointer items-center gap-2 rounded-xl border bg-card/70 px-2.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground sm:w-52 sm:px-3"
      >
        <Search className="size-4 shrink-0" />
        <span className="hidden flex-1 text-left sm:inline">Search campus</span>
        <kbd className="hidden rounded-md border bg-muted px-1.5 font-mono text-[10px] sm:inline">{isMac ? "⌘" : "Ctrl"} K</kbd>
      </button>
      <CommandDialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o) setTerm("");
        }}
        title="Search the campus"
        description="Find courses, library resources, teachings, classes and Student Square posts"
        className="top-[12%] translate-y-0 sm:max-w-xl"
        shouldFilter={false}
      >
        {/* Results are already filtered by the server, so the built-in filter is turned off. */}
        <CommandInput value={term} onValueChange={setTerm} placeholder="Search courses, library, teachings, classes, posts..." />
        <CommandList className="max-h-[60vh]">
          {!searching ? (
            <>
              {recent.length > 0 && (
                <CommandGroup heading="Recent searches">
                  {recent.map((r) => (
                    <CommandItem key={r} value={`recent-${r}`} onSelect={() => setTerm(r)} className="cursor-pointer">
                      <Clock /> {r}
                    </CommandItem>
                  ))}
                  <CommandItem value="clear-recent" onSelect={clear} className="cursor-pointer text-muted-foreground">
                    Clear recent searches
                  </CommandItem>
                </CommandGroup>
              )}
              {recent.length > 0 && <CommandSeparator />}
              <CommandGroup heading="Quick links">
                {QUICK_LINKS.map(({ to, label, icon: Icon }) => (
                  <CommandItem key={to} value={`link-${to}`} onSelect={() => go(to)} className="cursor-pointer">
                    <Icon /> {label}
                  </CommandItem>
                ))}
              </CommandGroup>
            </>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 py-8 text-sm text-muted-foreground">
              <Spinner /> Searching...
            </div>
          ) : (
            <>
              <CommandEmpty>No matches for "{debounced}". Try a different word.</CommandEmpty>
              {GROUPS.map(({ kind, label, icon: Icon }) => {
                const rows = (hits ?? []).filter((h) => h.kind === kind);
                if (rows.length === 0) return null;
                return (
                  <CommandGroup key={kind} heading={label}>
                    {rows.map((h) => (
                      <CommandItem key={h.id} value={`${kind}-${h.id}`} onSelect={() => go(h.link)} className="cursor-pointer">
                        <Icon className="text-primary" />
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium">{h.title}</p>
                          {h.subtitle && <p className="truncate text-xs text-muted-foreground">{subtitleFor(h)}</p>}
                        </div>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                );
              })}
            </>
          )}
        </CommandList>
        <div className="hidden items-center justify-end gap-3 border-t px-3 py-2 text-xs text-muted-foreground sm:flex">
          <span>Open with</span>
          <CommandShortcut>{isMac ? "⌘" : "Ctrl"} K</CommandShortcut>
        </div>
      </CommandDialog>
    </>
  );
}
