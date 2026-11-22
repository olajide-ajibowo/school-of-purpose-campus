import { Link2, MonitorPlay } from "lucide-react";
import type { Venue } from "@/convex/live/meetingLink.ts";
import { Input } from "@/components/ui/input.tsx";
import { cn } from "@/lib/utils.ts";

const OPTIONS: { value: Venue; label: string; hint: string; icon: typeof Link2 }[] = [
  { value: "classroom", label: "In-app classroom", hint: "Attendance, questions and hand-raising. Uses LiveKit minutes.", icon: MonitorPlay },
  { value: "link", label: "Meeting link", hint: "Free. Google Meet, Zoom, YouTube Live or Jitsi.", icon: Link2 },
];

type Props = {
  venue: Venue;
  onVenueChange: (v: Venue) => void;
  link: string;
  onLinkChange: (v: string) => void;
  className?: string;
};

// Lets staff choose where a class happens: inside the app, or on a free outside meeting link.
export default function VenuePicker({ venue, onVenueChange, link, onLinkChange, className }: Props) {
  return (
    <fieldset className={cn("space-y-2", className)}>
      <legend className="pb-1 text-sm font-medium">Where will the class happen?</legend>
      <div role="radiogroup" aria-label="Where will the class happen?" className="grid gap-2 sm:grid-cols-2">
        {OPTIONS.map(({ value, label, hint, icon: Icon }) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={venue === value}
            onClick={() => onVenueChange(value)}
            className={cn(
              "flex cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
              venue === value ? "border-primary bg-primary/10" : "hover:bg-muted",
            )}
          >
            <Icon className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
            <span className="space-y-0.5">
              <span className="block text-sm font-medium">{label}</span>
              <span className="block text-xs text-muted-foreground">{hint}</span>
            </span>
          </button>
        ))}
      </div>
      {venue === "link" && (
        <Input
          required
          type="url"
          inputMode="url"
          aria-label="Meeting link"
          placeholder="https://meet.google.com/abc-defg-hij"
          value={link}
          onChange={(e) => onLinkChange(e.target.value)}
        />
      )}
    </fieldset>
  );
}
