import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { cn } from "@/lib/utils.ts";

export default function NotificationPrefs({ className }: { className?: string }) {
  const prefs = useQuery(api.notifications.prefs, {});
  const setPrefs = useMutation(api.notifications.setPrefs);
  if (!prefs) return <Skeleton className="h-20" />;
  return (
    <div className={cn("space-y-3", className)}>
      <h2 className="font-semibold">Notifications</h2>
      <div className="flex items-start gap-2 rounded-lg bg-secondary/60 p-3">
        <Switch id="n-email" checked={prefs.email} onCheckedChange={(email) => setPrefs({ ...prefs, email })} />
        <Label htmlFor="n-email" className="block leading-snug">
          Also send them to my email
          <span className="block text-xs font-normal text-muted-foreground">Admission decisions are always emailed, whatever you choose here.</span>
        </Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="n-reviews" checked={prefs.reviews} onCheckedChange={(reviews) => setPrefs({ ...prefs, reviews })} />
        <Label htmlFor="n-reviews">Reviews and approvals</Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="n-messages" checked={prefs.messages} onCheckedChange={(messages) => setPrefs({ ...prefs, messages })} />
        <Label htmlFor="n-messages">Direct messages (including email alerts)</Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="n-classes" checked={prefs.classes} onCheckedChange={(classes) => setPrefs({ ...prefs, classes })} />
        <Label htmlFor="n-classes">Class reminders (in-app and email, about 30 minutes before)</Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="n-letter" checked={prefs.weeklyLetter} onCheckedChange={(weeklyLetter) => setPrefs({ ...prefs, weeklyLetter })} />
        <Label htmlFor="n-letter">The Monday Letter from Olajide (once a week)</Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="n-engagement" checked={prefs.engagement} onCheckedChange={(engagement) => setPrefs({ ...prefs, engagement })} />
        <Label htmlFor="n-engagement">Welcome emails and tips for getting started</Label>
      </div>
    </div>
  );
}
