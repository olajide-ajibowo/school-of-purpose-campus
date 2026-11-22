import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { useViewer } from "@/hooks/use-viewer.ts";
import { useFields } from "../_lib/use-fields.ts";
import ClassroomHealth from "./classroom-health.tsx";
import SessionVenue from "./session-venue.tsx";
import VenuePicker from "./venue-picker.tsx";
import type { Venue } from "@/convex/live/meetingLink.ts";

function Attendance({ sessionId }: { sessionId: Id<"sessions"> }) {
  const rows = useQuery(api.live.sessions.attendanceFor, { sessionId });
  if (!rows) return <Skeleton className="h-6 w-full" />;
  return (
    <p className="text-xs text-muted-foreground">
      Attended ({rows.length}): {rows.map((r) => r.user?.name ?? r.user?.email ?? "Student").join(", ") || "none yet"}
    </p>
  );
}

export default function SessionsTab() {
  const { isAdmin } = useViewer();
  const cohorts = useQuery(api.academics.enrolment.listCohorts, isAdmin ? {} : "skip");
  const [cohortId, setCohortId] = useState<string>("");
  const sessions = useQuery(api.live.sessions.listForCohort, cohortId ? { cohortId: cohortId as Id<"cohorts"> } : "skip");
  const create = useMutation(api.live.sessions.createSession);
  const remove = useMutation(api.live.sessions.deleteSession);
  const f = useFields({ title: "", lecturerName: "", startsAt: "", durationMin: "90", notes: "" });
  const [venue, setVenue] = useState<Venue>("classroom");
  const [link, setLink] = useState("");
  const useLink = venue === "link";
  const { run, pending } = useAction(
    () =>
      create({
        cohortId: cohortId as Id<"cohorts">,
        title: f.values.title,
        lecturerName: f.values.lecturerName,
        startsAt: new Date(f.values.startsAt).toISOString(),
        durationMin: Number(f.values.durationMin),
        notes: f.values.notes || undefined,
        meetingUrl: useLink ? link : undefined,
      }),
    useLink ? "Class scheduled. Students will join with the meeting link." : "Class scheduled. It will run in the app's live classroom.",
  );
  if (!isAdmin) return <p className="text-muted-foreground">Admin access required to schedule classes.</p>;
  return (
    <div className="space-y-4">
      <ClassroomHealth />
      <Select value={cohortId} onValueChange={setCohortId}>
        <SelectTrigger className="w-full sm:max-w-sm" aria-label="Cohort"><SelectValue placeholder="Choose a cohort" /></SelectTrigger>
        <SelectContent>
          {cohorts?.map((c) => <SelectItem key={c.cohort._id} value={c.cohort._id}>{c.cohort.name}</SelectItem>)}
        </SelectContent>
      </Select>
      {cohortId && (
        <>
          <form
            className="grid gap-2 rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-5 sm:grid-cols-2"
            onSubmit={async (e) => {
              e.preventDefault();
              if (await run()) {
                f.reset();
                setLink("");
              }
            }}
          >
            <Input required placeholder="Class title" value={f.values.title} onChange={f.set("title")} />
            <Input required placeholder="Lecturer name" value={f.values.lecturerName} onChange={f.set("lecturerName")} />
            <Input required type="datetime-local" aria-label="Start date and time" value={f.values.startsAt} onChange={f.set("startsAt")} />
            <Input required type="number" min={15} max={480} placeholder="Minutes" value={f.values.durationMin} onChange={f.set("durationMin")} />
            <VenuePicker className="sm:col-span-2" venue={venue} onVenueChange={setVenue} link={link} onLinkChange={setLink} />
            <Textarea className="sm:col-span-2" placeholder="Notes for students" value={f.values.notes} onChange={f.set("notes")} />
            <Button type="submit" disabled={pending}>Schedule class</Button>
          </form>
          {sessions?.map((s) => (
            <div key={s._id} className="space-y-1 rounded-xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-4">
              <div className="flex items-center justify-between gap-2">
                <p className="font-medium">{s.title} &middot; {new Date(s.startsAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>
                <Button size="sm" variant="ghost" onClick={() => remove({ sessionId: s._id })}>Delete</Button>
              </div>
              <Attendance sessionId={s._id} />
              <SessionVenue session={s} />
            </div>
          ))}
        </>
      )}
    </div>
  );
}
