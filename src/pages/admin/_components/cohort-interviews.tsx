import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { addMinutes, format } from "date-fns";
import { CalendarPlus, MessageCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { errorMessage } from "@/hooks/use-action.ts";
import ShareInterviewLink from "./share-interview-link.tsx";

const DURATIONS = ["15", "20", "30", "45", "60"];
const waLink = (n: string) => `https://wa.me/${n.replace(/\D/g, "")}`;

// Back-to-back times from a local date and start time, sent to the server as UTC.
function buildTimes(date: string, time: string, count: number, minutes: number): string[] {
  const first = new Date(`${date}T${time}`);
  if (Number.isNaN(first.getTime())) return [];
  return Array.from({ length: count }, (_, i) => addMinutes(first, i * minutes).toISOString());
}

function AddSlots({ cohortId }: { cohortId: Id<"cohorts"> }) {
  const add = useMutation(api.academics.interviews.addSlots);
  const [date, setDate] = useState("");
  const [time, setTime] = useState("10:00");
  const [count, setCount] = useState("4");
  const [duration, setDuration] = useState("30");
  const [location, setLocation] = useState("");
  const [busy, setBusy] = useState(false);

  const n = Math.min(20, Math.max(1, Number(count) || 1));
  const times = date && time ? buildTimes(date, time, n, Number(duration)) : [];
  const last = times.at(-1);

  const submit = async () => {
    if (times.length === 0) return toast.error("Pick a date and start time");
    setBusy(true);
    try {
      const added = await add({ cohortId, startsAt: times, durationMinutes: Number(duration), location: location || undefined });
      toast.success(added ? `${added} interview ${added === 1 ? "time" : "times"} added` : "Those times already exist");
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-3 rounded-xl border bg-background/60 p-3">
      <div className="grid gap-3 sm:grid-cols-4">
        <div className="space-y-1.5"><Label>Date</Label><Input type="date" aria-label="Date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>First interview</Label><Input type="time" aria-label="First interview time" value={time} onChange={(e) => setTime(e.target.value)} /></div>
        <div className="space-y-1.5"><Label>How many</Label><Input type="number" aria-label="How many interviews" min={1} max={20} value={count} onChange={(e) => setCount(e.target.value)} /></div>
        <div className="space-y-1.5">
          <Label>Length</Label>
          <Select value={duration} onValueChange={setDuration}>
            <SelectTrigger className="w-full" aria-label="Interview length"><SelectValue /></SelectTrigger>
            <SelectContent>{DURATIONS.map((d) => <SelectItem key={d} value={d}>{d} minutes</SelectItem>)}</SelectContent>
          </Select>
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Meeting link or place <span className="font-normal text-muted-foreground">(optional, shown after booking)</span></Label>
        <Input value={location} onChange={(e) => setLocation(e.target.value)} placeholder="https://meet.google.com/abc-defg-hij" />
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-muted-foreground">
          {last ? `${n} times from ${format(new Date(times[0]!), "h:mm a")} to ${format(addMinutes(new Date(last), Number(duration)), "h:mm a")}, your local time` : "Times use your local time zone"}
        </p>
        <Button size="sm" onClick={() => void submit()} disabled={busy}>
          {busy ? <Spinner /> : <CalendarPlus className="size-4" />} Add times
        </Button>
      </div>
    </div>
  );
}

export default function CohortInterviews({ cohortId }: { cohortId: Id<"cohorts"> }) {
  const slots = useQuery(api.academics.interviews.listForCohort, { cohortId });
  const remove = useMutation(api.academics.interviews.removeSlot);
  const [adding, setAdding] = useState(false);
  if (slots === undefined) return <Skeleton className="h-12 w-full" />;
  const booked = slots.filter((s) => s.student).length;
  const now = new Date().toISOString();

  const onRemove = async (id: Id<"interviewSlots">) => {
    try {
      await remove({ slotId: id });
      toast.success("Interview time removed");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-semibold">
          Interviews <span className="font-normal text-muted-foreground">{slots.length} times, {booked} booked</span>
        </p>
        <Button size="sm" variant="secondary" onClick={() => setAdding((a) => !a)}>{adding ? "Done" : "Add interview times"}</Button>
      </div>
      {adding && <AddSlots cohortId={cohortId} />}
      {slots.length === 0 ? (
        <p className="text-sm text-muted-foreground">No interview times yet. Add some so applicants can book.</p>
      ) : (
        <div className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
          {slots.map((s) => (
            <div key={s._id} className={`flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2 text-sm ${s.startsAt < now ? "opacity-60" : ""}`}>
              <span className="min-w-40 font-medium">{format(new Date(s.startsAt), "EEE d MMM, h:mm a")}</span>
              <span className="text-xs text-muted-foreground">{s.durationMinutes}m</span>
              <span className="min-w-0 flex-1 truncate">
                {s.student ? <>{s.student.name}{s.student.email && <span className="text-muted-foreground"> · {s.student.email}</span>}</> : <Badge variant="secondary">Open</Badge>}
              </span>
              {s.student && (
                <ShareInterviewLink slotId={s._id} startsAt={s.startsAt} studentName={s.student.name} defaultLink={s.sharedLink ?? s.location ?? ""} sharedAt={s.sharedAt} />
              )}
              {s.student?.whatsapp && (
                <Button asChild size="icon" variant="ghost" className="size-9 sm:size-8"><a href={waLink(s.student.whatsapp)} target="_blank" rel="noreferrer" aria-label="WhatsApp"><MessageCircle className="size-4" /></a></Button>
              )}
              <Button size="icon" variant="ghost" className="size-9 sm:size-8" aria-label="Remove time" onClick={() => void onRemove(s._id)}><Trash2 className="size-4" /></Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
