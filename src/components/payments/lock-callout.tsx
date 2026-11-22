import { Link } from "react-router-dom";
import { Lock, MessageCircle, Ticket, Wallet } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";

export type LockKind = "apply" | "pass" | "pay" | "contact";

const VIEW: Record<LockKind, { badge: string; icon: typeof Lock; action: string; to: string; tone: string }> = {
  pass: { badge: "Included in Campus Pass", icon: Ticket, action: "Get Campus Pass", to: "/admissions", tone: "bg-primary/10 text-primary" },
  pay: { badge: "Pay to unlock", icon: Wallet, action: "Pay to unlock", to: "/payments", tone: "bg-chart-4/20 text-foreground" },
  apply: { badge: "Apply to unlock", icon: Lock, action: "Go to Admissions", to: "/admissions", tone: "bg-muted text-muted-foreground" },
  contact: { badge: "Locked", icon: MessageCircle, action: "Contact the school", to: "/contact", tone: "bg-muted text-muted-foreground" },
};

// The badge alone, for outlines and lists.
export function LockBadge({ kind, className }: { kind: LockKind; className?: string }) {
  const v = VIEW[kind];
  return <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold", v.tone, className)}><v.icon className="size-3.5" /> {v.badge}</span>;
}

// Explains why lessons are closed and gives one clear next step.
export default function LockCallout({ kind, reason, centred }: { kind: LockKind; reason: string; centred?: boolean }) {
  const v = VIEW[kind];
  return (
    <div className={cn("flex gap-4 rounded-2xl border border-border/70 bg-card p-5", centred ? "flex-col items-center text-center" : "flex-col items-start sm:flex-row sm:items-center")}>
      <span className={cn("grid size-11 shrink-0 place-items-center rounded-full", v.tone)}><v.icon className="size-5" aria-hidden="true" /></span>
      <div className="flex-1 space-y-1">
        <LockBadge kind={kind} />
        <p className="text-sm text-muted-foreground">{reason}</p>
      </div>
      <Button asChild size="sm"><Link to={v.to}>{v.action}</Link></Button>
    </div>
  );
}
