import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { format } from "date-fns";
import { CalendarCheck, CalendarClock, MapPin, Video } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const dayKey = (iso: string) => format(new Date(iso), "yyyy-MM-dd");
const isLink = (s: string) => /^https?:\/\//i.test(s);

export default function InterviewPicker({ cohortId }: { cohortId: Id<"cohorts"> }) {
  const data = useQuery(api.academics.interviews.forStudent, { cohortId });
  const book = useMutation(api.academics.interviews.book);
  const cancel = useMutation(api.academics.interviews.cancel);
  const [busy, setBusy] = useState<string | null>(null);
  const [changing, setChanging] = useState(false);

  if (data === undefined) return <Skeleton className="h-40 w-full rounded-2xl" />;

  const run = async (key: string, fn: () => Promise<unknown>, ok: string) => {
    setBusy(key);
    try {
      await fn();
      toast.success(ok);
      setChanging(false);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const { booking, open } = data;
  const days = [...new Set(open.map((s) => dayKey(s.startsAt)))];

  return (
    <div className="space-y-4 rounded-2xl border bg-background/60 p-4 text-left sm:p-5">
      <div className="space-y-1">
        <h3 className="flex items-center gap-2 text-lg font-semibold"><CalendarClock className="size-5 text-primary" /> Admission interview</h3>
        <p className="text-sm text-muted-foreground">Pick a time for a short conversation with the school before your cohort begins. Times are shown in your time zone ({zone}).</p>
      </div>

      {booking && (
        <div className="space-y-3 rounded-xl border border-primary/40 bg-primary/5 p-4">
          <p className="flex items-center gap-2 font-semibold"><CalendarCheck className="size-5 text-chart-2" /> Booked</p>
          <p className="text-sm">{format(new Date(booking.startsAt), "EEEE d MMMM yyyy, h:mm a")} · {booking.durationMinutes} minutes</p>
          {booking.location && (isLink(booking.location) ? (
            <div className="space-y-1.5">
              <Button asChild size="sm">
                <a href={booking.location} target="_blank" rel="noreferrer"><Video className="size-4" /> Join interview</a>
              </Button>
              <p className="break-all text-xs text-muted-foreground">{booking.location}</p>
            </div>
          ) : (
            <p className="flex items-start gap-2 text-sm">
              <MapPin className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
              <span className="break-words">{booking.location}</span>
            </p>
          ))}
          {!booking.location && <p className="text-sm text-muted-foreground">The school will share the meeting link here and on your dashboard.</p>}
          <div className="flex flex-wrap gap-2">
            {open.length > 0 && <Button size="sm" variant="secondary" onClick={() => setChanging((c) => !c)}>{changing ? "Keep this time" : "Change time"}</Button>}
            <Button size="sm" variant="ghost" disabled={busy === "cancel"} onClick={() => void run("cancel", () => cancel({ cohortId }), "Interview cancelled")}>
              {busy === "cancel" ? <Spinner /> : null} Cancel interview
            </Button>
          </div>
        </div>
      )}

      {(!booking || changing) && (
        open.length === 0 ? (
          <p className="rounded-xl border border-dashed p-4 text-center text-sm text-muted-foreground">
            No interview times are available yet. The school will add them soon. Check back here.
          </p>
        ) : (
          <div className="space-y-4">
            {days.map((d) => (
              <div key={d} className="space-y-2">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{format(new Date(d + "T00:00"), "EEEE d MMMM")}</p>
                <div className="flex flex-wrap gap-2">
                  {open.filter((s) => dayKey(s.startsAt) === d).map((s) => (
                    <button
                      key={s._id}
                      type="button"
                      disabled={busy !== null}
                      onClick={() => void run(s._id, () => book({ slotId: s._id }), booking ? "Interview moved" : "Interview booked")}
                      className={cn("flex cursor-pointer items-center gap-1.5 rounded-lg border bg-card px-3 py-2 text-sm font-medium transition-colors hover:border-primary hover:bg-primary/5 disabled:cursor-not-allowed disabled:opacity-60")}
                    >
                      {busy === s._id && <Spinner />}
                      {format(new Date(s.startsAt), "h:mm a")}
                      <span className="text-xs font-normal text-muted-foreground">{s.durationMinutes}m</span>
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )
      )}
    </div>
  );
}
