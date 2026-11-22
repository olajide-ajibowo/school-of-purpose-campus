import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { cn } from "@/lib/utils.ts";
import { kindInfo } from "@/lib/lesson-kinds.ts";
import { CheckCircle2, Lock } from "lucide-react";
import { partLabel } from "../_lib/parts.ts";

type Props = {
  parts: Doc<"lessons">[];
  unitTitle: string | null;
  activeId: string;
  done: Set<string>;
  locked: Set<string>;
  onSelect: (id: string) => void;
};

// Switches between the parts of one lesson (for example Video and Lesson notes).
export default function PartTabs({ parts, unitTitle, activeId, done, locked, onSelect }: Props) {
  if (parts.length < 2) return null;
  return (
    <div role="tablist" className="flex gap-1 overflow-x-auto rounded-xl bg-muted p-1">
      {parts.map((p) => {
        const active = p._id === activeId;
        const Icon = done.has(p._id) ? CheckCircle2 : locked.has(p._id) ? Lock : kindInfo(p.kind).icon;
        return (
          <button
            key={p._id}
            role="tab"
            aria-selected={active}
            onClick={() => onSelect(p._id)}
            className={cn(
              "flex min-w-0 flex-1 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <Icon className={cn("size-4 shrink-0", done.has(p._id) && "text-chart-2")} aria-hidden="true" />
            <span className="truncate">{partLabel(p, unitTitle)}</span>
          </button>
        );
      })}
    </div>
  );
}
