import { AlertTriangle, CheckCircle2, Eye } from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type StandingKey = "on_track" | "watch" | "behind";

// Shared look for a student's standing, used by the student page and the staff list.
export const STANDING: Record<StandingKey, { label: string; icon: LucideIcon; badge: string }> = {
  on_track: { label: "On track", icon: CheckCircle2, badge: "bg-accent/30 text-accent-foreground dark:text-foreground" },
  watch: { label: "Keep an eye", icon: Eye, badge: "bg-chart-4/30 text-foreground" },
  behind: { label: "Falling behind", icon: AlertTriangle, badge: "bg-destructive/15 text-destructive" },
};
