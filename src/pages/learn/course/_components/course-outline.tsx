import { CheckCircle2, Lock } from "lucide-react";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { cn } from "@/lib/utils.ts";
import { kindInfo } from "@/lib/lesson-kinds.ts";
import { partLabel } from "../_lib/parts.ts";

type Lesson = Doc<"lessons">;
export type OutlineGroup = { key: string; code: string | null; title: string | null; items: Lesson[] };

type Props = {
  groups: OutlineGroup[];
  activeId: string | undefined;
  done: Set<string>;
  locked: Set<string>;
  onSelect: (id: string) => void;
};

function GroupStatus({ items, done }: { items: Lesson[]; done: Set<string> }) {
  const finished = items.length > 0 && items.every((l) => done.has(l._id));
  if (finished) return <CheckCircle2 className="size-4 shrink-0 text-chart-2" aria-label="Completed" />;
  return null;
}

// One heading per lesson (code shown once), with its parts listed underneath by short name.
export default function CourseOutline({ groups, activeId, done, locked, onSelect }: Props) {
  return (
    <div className="space-y-1">
      {groups.map((g) => {
        const isCurrent = g.items.some((l) => l._id === activeId);
        return (
          <div key={g.key} className={cn("rounded-xl p-2 transition-colors", isCurrent && "bg-muted/70")}>
            {g.title && (
              <div className="flex items-start gap-2 px-1.5 pb-1">
                <div className="min-w-0 flex-1">
                  {g.code && <p className="font-mono text-[11px] font-semibold text-muted-foreground">{g.code}</p>}
                  <p className="text-sm font-semibold leading-snug">{g.title}</p>
                </div>
                <GroupStatus items={g.items} done={done} />
              </div>
            )}
            <ol className={cn("space-y-0.5", g.title && "ml-1.5 border-l border-border pl-2")}>
              {g.items.map((l) => {
                const active = l._id === activeId;
                const isDone = done.has(l._id);
                const isLocked = locked.has(l._id);
                const Icon = isDone ? CheckCircle2 : isLocked ? Lock : kindInfo(l.kind).icon;
                return (
                  <li key={l._id}>
                    <button
                      onClick={() => onSelect(l._id)}
                      aria-current={active ? "step" : undefined}
                      className={cn(
                        "flex w-full cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors",
                        active ? "bg-primary font-medium text-primary-foreground" : "text-foreground/80 hover:bg-background",
                        isLocked && !active && "text-muted-foreground",
                      )}
                    >
                      <Icon className={cn("size-4 shrink-0", !active && isDone && "text-chart-2")} aria-hidden="true" />
                      <span className="min-w-0 flex-1 break-words leading-snug">{partLabel(l, g.title)}</span>
                      {l.isPreview && (
                        <span className={cn("shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide", active ? "bg-primary-foreground/20" : "bg-accent/30 text-accent-foreground")}>Preview</span>
                      )}
                    </button>
                  </li>
                );
              })}
            </ol>
          </div>
        );
      })}
    </div>
  );
}
