import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { ChevronRight, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils.ts";

type Props = {
  title: string;
  icon?: LucideIcon;
  action?: { label: string; to: string };
  headerExtra?: ReactNode;
  className?: string;
  children: ReactNode;
};

// One calm card style for every dashboard section: a small heading row, then content.
export default function Panel({ title, icon: Icon, action, headerExtra, className, children }: Props) {
  return (
    <section className={cn("h-full rounded-3xl border bg-card p-6 shadow-sm", className)}>
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-sans text-sm font-semibold tracking-normal text-muted-foreground">
          {Icon && <Icon className="size-4 text-primary" aria-hidden="true" />}
          {title}
        </h2>
        {headerExtra}
        {action && (
          <Link to={action.to} className="flex shrink-0 items-center gap-0.5 text-sm font-medium text-primary hover:underline">
            {action.label} <ChevronRight className="size-3.5" />
          </Link>
        )}
      </div>
      {children}
    </section>
  );
}
