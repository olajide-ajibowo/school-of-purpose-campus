import { useMutation, useQuery } from "convex/react";
import { BellOff, BellRing, CalendarClock, Flame, Megaphone, type LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { usePushNotifications, type PushStatus } from "@/hooks/use-push-notifications.ts";
import { cn } from "@/lib/utils.ts";

type PrefKey = "pushClasses" | "pushAnnouncements" | "pushStreak";

const KINDS: { key: PrefKey; label: string; hint: string; icon: LucideIcon }[] = [
  { key: "pushClasses", label: "Live classes", hint: "About 30 minutes before a class in your cohort starts", icon: CalendarClock },
  { key: "pushAnnouncements", label: "Announcements", hint: "When the school posts a new announcement", icon: Megaphone },
  { key: "pushStreak", label: "Streak nudges", hint: "If you have not learned for about 20 hours", icon: Flame },
];

const STATUS_TEXT: Partial<Record<PushStatus, string>> = {
  iframe: "Reminders cannot be turned on inside the editor preview. Open your published site to switch them on.",
  unsupported: "This browser does not support push reminders. On iPhone, add the site to your Home Screen first (iOS 16.4 or later).",
  denied: "Notifications are blocked for this site. Allow them in your browser's site settings, then reload the page.",
};

function DeviceToggle() {
  const { status, subscribe, unsubscribe } = usePushNotifications();
  const note = STATUS_TEXT[status];
  if (note) return <p className="rounded-xl bg-muted p-3 text-sm text-muted-foreground">{note}</p>;
  const on = status === "subscribed";
  const toggle = async () => {
    try {
      if (on) {
        await unsubscribe();
        toast.success("Reminders turned off on this device");
      } else if (await subscribe()) {
        toast.success("Reminders turned on for this device");
      }
    } catch (err) {
      console.error(err);
      toast.error("Could not change reminders. Please try again.");
    }
  };
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-primary/5 p-3">
      <div className="flex items-center gap-3">
        {on ? <BellRing className="size-5 text-primary" /> : <BellOff className="size-5 text-muted-foreground" />}
        <div>
          <p className="text-sm font-medium">{on ? "On for this device" : "Off on this device"}</p>
          <p className="text-xs text-muted-foreground">Each phone or computer is turned on separately.</p>
        </div>
      </div>
      <Button size="sm" variant={on ? "secondary" : "default"} onClick={toggle} disabled={status === "loading"}>
        {status === "loading" && <Spinner />}
        {on ? "Turn off" : "Turn on reminders"}
      </Button>
    </div>
  );
}

export default function PushSettings({ className }: { className?: string }) {
  const prefs = useQuery(api.push.devices.prefs, {});
  const setPrefs = useMutation(api.push.devices.setPrefs);
  return (
    <div className={cn("space-y-4", className)}>
      <div>
        <h2 className="font-semibold">Push reminders</h2>
        <p className="text-sm text-muted-foreground">Get a reminder on your device even when the campus is closed.</p>
      </div>
      <DeviceToggle />
      {prefs === undefined ? (
        <Skeleton className="h-28" />
      ) : (
        <div className="space-y-3">
          {KINDS.map(({ key, label, hint, icon: Icon }) => (
            <div key={key} className="flex items-start gap-3">
              <Switch
                id={`push-${key}`}
                checked={prefs[key]}
                onCheckedChange={(value) => setPrefs({ ...prefs, [key]: value }).catch(() => toast.error("Could not save"))}
                className="mt-0.5"
              />
              <Label htmlFor={`push-${key}`} className="flex cursor-pointer flex-col items-start gap-0.5">
                <span className="flex items-center gap-1.5"><Icon className="size-4 text-primary" />{label}</span>
                <span className="text-xs font-normal text-muted-foreground">{hint}</span>
              </Label>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
