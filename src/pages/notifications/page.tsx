import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { Bell } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { cn } from "@/lib/utils.ts";
import NotificationPrefs from "@/components/notification-prefs.tsx";
import PushSettings from "./_components/push-settings.tsx";

const GLASS = "rounded-2xl border border-foreground/10 bg-card/60 p-5 backdrop-blur-xl";

export default function NotificationsPage() {
  const items = useQuery(api.notifications.list, {});
  const markRead = useMutation(api.notifications.markRead);
  const markAll = useMutation(api.notifications.markAllRead);
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-3xl font-semibold">Notifications</h1>
        <Button variant="secondary" onClick={() => markAll({})}>Mark all read</Button>
      </div>
      {items === undefined ? <Skeleton className="h-24" /> : items.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><Bell /></EmptyMedia>
            <EmptyTitle>You are all caught up</EmptyTitle>
            <EmptyDescription>Class reminders, review results and messages will show up here.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : items.map((n) => (
        <Link key={n._id} to={n.link} onClick={() => markRead({ notificationId: n._id })} className={cn(GLASS, "block", !n.read && "border-primary/50")}>
          <p className="font-semibold">{n.title}{!n.read && <span className="ml-2 text-xs text-primary">New</span>}</p>
          <p className="text-sm text-muted-foreground">{n.body}</p>
          <p className="mt-1 text-xs text-muted-foreground">{new Date(n._creationTime).toLocaleString()}</p>
        </Link>
      ))}
      <NotificationPrefs className={GLASS} />
      <PushSettings className={GLASS} />
    </div>
  );
}
