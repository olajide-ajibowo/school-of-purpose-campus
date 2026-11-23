import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { Bell, CalendarDays, ChevronDown, MessageCircle, Settings2, Star } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { cn } from "@/lib/utils.ts";
import NotificationPrefs from "@/components/notification-prefs.tsx";
import PushSettings from "./_components/push-settings.tsx";
import { fmtDate } from "@/lib/dates.ts";

const PANEL = "rounded-2xl border border-foreground/10 bg-card/60 p-5 backdrop-blur-xl";
const ICON = { reviews: Star, messages: MessageCircle, classes: CalendarDays } as const;

function when(ms: number) {
  const mins = Math.round((Date.now() - ms) / 60_000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  return fmtDate(ms);
}

function groupOf(ms: number): "Today" | "This week" | "Earlier" {
  const age = Date.now() - ms;
  const startOfDay = new Date(); startOfDay.setHours(0, 0, 0, 0);
  if (ms >= startOfDay.getTime()) return "Today";
  return age < 7 * 86_400_000 ? "This week" : "Earlier";
}

export default function NotificationsPage() {
  const items = useQuery(api.notifications.list, {});
  const markRead = useMutation(api.notifications.markRead);
  const markAll = useMutation(api.notifications.markAllRead);
  const [settings, setSettings] = useState(false);
  const unread = items?.filter((n) => !n.read).length ?? 0;
  const groups = (["Today", "This week", "Earlier"] as const).map((g) => ({ g, rows: (items ?? []).filter((n) => groupOf(n._creationTime) === g) })).filter((x) => x.rows.length > 0);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-3xl font-semibold">Notifications</h1>
          <p className="text-muted-foreground">{unread ? `${unread} new` : "You're all caught up"}</p>
        </div>
        {unread > 0 && <Button variant="secondary" className="rounded-full" onClick={() => markAll({})}>Mark all as read</Button>}
      </div>

      {items === undefined ? <Skeleton className="h-24 rounded-2xl" /> : items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><Bell /></EmptyMedia>
            <EmptyTitle>You're all caught up</EmptyTitle>
            <EmptyDescription>Class reminders, review results and messages will show up here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : groups.map(({ g, rows }) => (
        <section key={g} aria-labelledby={`n-${g}`} className="space-y-2">
          <h2 id={`n-${g}`} className="text-sm font-semibold text-muted-foreground">{g}</h2>
          <ul className="divide-y overflow-hidden rounded-2xl border bg-card">
            {rows.map((n) => {
              const Icon = ICON[n.category] ?? Bell;
              return (
                <li key={n._id}>
                  <Link to={n.link} onClick={() => { if (!n.read) void markRead({ notificationId: n._id }); }} className={cn("flex gap-3 p-4 transition-colors hover:bg-muted/60", !n.read && "bg-secondary/40")}>
                    <span className={cn("flex size-9 shrink-0 items-center justify-center rounded-xl", n.read ? "bg-muted text-muted-foreground" : "bg-primary text-primary-foreground")}>
                      <Icon className="size-4" aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="flex items-start justify-between gap-2">
                        <span className={cn("leading-snug", n.read ? "font-medium" : "font-semibold")}>{n.title}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{when(n._creationTime)}</span>
                      </span>
                      <span className="mt-0.5 line-clamp-2 block text-sm text-muted-foreground">{n.body}</span>
                    </span>
                    {!n.read && <span className="mt-2 size-2 shrink-0 rounded-full bg-accent" aria-label="New" />}
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      <div className="rounded-2xl border bg-card">
        <button type="button" aria-expanded={settings} onClick={() => setSettings((v) => !v)} className="flex w-full cursor-pointer items-center gap-2 p-4 text-left font-medium">
          <Settings2 className="size-4 text-primary" aria-hidden="true" /> Notification settings
          <ChevronDown className={cn("ml-auto size-4 transition-transform", settings && "rotate-180")} aria-hidden="true" />
        </button>
        {settings && (
          <div className="space-y-4 border-t p-4">
            <NotificationPrefs className={PANEL} />
            <PushSettings className={PANEL} />
          </div>
        )}
      </div>
    </div>
  );
}
