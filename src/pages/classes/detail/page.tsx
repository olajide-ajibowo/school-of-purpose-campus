import { useEffect, useState } from "react";
import { readWatch, saveWatch } from "../_lib/watch.ts";
import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ArrowLeft, Clock, Film, Link2, Trash2, Video } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc, Id } from "@/convex/_generated/dataModel.d.ts";
import { meetingProvider } from "@/convex/live/meetingLink.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { errorMessage } from "@/hooks/use-action.ts";
import { fmtDateTime } from "@/lib/dates.ts";
import Register from "./register.tsx";
import { CalendarButton, JoinButton, classState, countdown } from "../_components/join.tsx";

const CARD = "rounded-3xl border bg-card p-6 shadow-sm";
const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true, timeZone: "Africa/Lagos" });

// Recordings: a link the lecturer pasted (Zoom, YouTube...) and any older uploaded videos.
function Recordings({ session, isStaff }: { session: Doc<"sessions">; isStaff: boolean }) {
  const list = useQuery(api.live.classroom.recordings, { sessionId: session._id });
  const remove = useMutation(api.live.classroom.deleteRecording);
  const setLink = useMutation(api.live.sessions.setRecordingUrl);
  const [link, setLinkText] = useState(session.recordingUrl ?? "");
  const has = !!session.recordingUrl || (list?.length ?? 0) > 0;
  if (!isStaff && !has) {
    return (
      <section className={CARD}>
        <h2 className="flex items-center gap-2 font-serif text-xl font-semibold"><Film className="size-5 text-primary" aria-hidden="true" /> Recording</h2>
        <p className="mt-1 text-sm text-muted-foreground">If this class is recorded, your lecturer will add the recording here afterwards.</p>
      </section>
    );
  }
  return (
    <section className={`${CARD} space-y-4`}>
      <h2 className="flex items-center gap-2 font-serif text-xl font-semibold"><Film className="size-5 text-primary" aria-hidden="true" /> Recording</h2>
      {session.recordingUrl && (
        <Button asChild size="lg" className="rounded-full"><a href={session.recordingUrl} target="_blank" rel="noreferrer" onClick={() => saveWatch(session._id, { pos: 0, done: true })}><Video className="size-4" /> Watch the recording</a></Button>
      )}
      {list?.map((r) => (
        <div key={r._id} className="space-y-2">
          {r.url ? <video
            controls
            preload="metadata"
            src={r.url}
            className="aspect-video w-full rounded-xl bg-black"
            onLoadedMetadata={(e) => { const w = readWatch(session._id); if (w && !w.done && w.pos > 5) e.currentTarget.currentTime = w.pos; }}
            onTimeUpdate={(e) => { const v = e.currentTarget; if (Math.floor(v.currentTime) % 5 === 0) saveWatch(session._id, { pos: v.currentTime, done: v.duration > 0 && v.currentTime > v.duration - 30 }); }}
            onEnded={() => saveWatch(session._id, { pos: 0, done: true })}
          /> : <p className="text-sm text-muted-foreground">This recording is no longer available.</p>}
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Recorded {fmtDateTime(r.recordedAt)} · {Math.max(1, Math.round(r.durationSec / 60))} min</span>
            {isStaff && <Button size="sm" variant="ghost" onClick={() => void remove({ recordingId: r._id })}><Trash2 className="size-3.5" /> Delete</Button>}
          </div>
        </div>
      ))}
      {isStaff && (
        <form
          className="space-y-2 rounded-2xl bg-muted/50 p-4"
          onSubmit={(e) => { e.preventDefault(); void setLink({ sessionId: session._id, recordingUrl: link }).then(() => toast.success(link.trim() ? "Recording link saved. Students can watch it now." : "Recording link removed")).catch((err) => toast.error(errorMessage(err))); }}
        >
          <label htmlFor="rec-link" className="flex items-center gap-1.5 text-sm font-medium"><Link2 className="size-4" aria-hidden="true" /> Recording link (staff)</label>
          <p className="text-xs text-muted-foreground">Paste the Zoom cloud recording or YouTube link after the class. Students will see a Watch button.</p>
          <div className="flex gap-2">
            <Input id="rec-link" type="url" inputMode="url" placeholder="https://zoom.us/rec/share/..." value={link} onChange={(e) => setLinkText(e.target.value)} />
            <Button type="submit">Save</Button>
          </div>
        </form>
      )}
    </section>
  );
}

export default function ClassDetailPage() {
  const { sessionId } = useParams();
  const id = sessionId as Id<"sessions">;
  const session = useQuery(api.live.sessions.getSession, { sessionId: id });
  const { isStaff } = useViewer();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => { const t = window.setInterval(() => setNow(Date.now()), 30_000); return () => window.clearInterval(t); }, []);

  if (session === undefined) return <Skeleton className="h-60 w-full rounded-3xl" />;
  if (session === null) return <p>This class is not available to you.</p>;
  const state = classState(session, now);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <Link to="/classes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Lecture Hall</Link>

      <header className="brand-surface relative overflow-hidden rounded-3xl bg-[linear-gradient(140deg,var(--sidebar),var(--primary))] p-6 text-sidebar-foreground shadow-lg sm:p-8">
        <p className="text-sm">
          {state === "open"
            ? <span className="inline-flex items-center gap-1.5 rounded-full bg-red-600 px-2.5 py-1 text-xs font-semibold text-white"><span className="size-1.5 animate-pulse rounded-full bg-white" /> Live now</span>
            : state === "upcoming" ? <span className="text-accent">Live class · starts {countdown(session.startsAt, now)}</span>
              : <span className="text-sidebar-foreground/70">This class has ended</span>}
        </p>
        <h1 className="mt-2 font-serif text-3xl font-semibold leading-tight sm:text-4xl">{session.title}</h1>
        <p className="mt-1 text-sidebar-foreground/85">{when(session.startsAt)} (Lagos time) · {session.durationMin} min · with {session.lecturerName}</p>
        {session.notes && <p className="mt-3 max-w-prose text-sm text-sidebar-foreground/80">{session.notes}</p>}
        {state !== "ended" && (
          <div className="mt-5 flex flex-wrap gap-2">
            <JoinButton sessionId={id} meetingUrl={session.meetingUrl} open={state === "open" || isStaff} className="rounded-full" />
            <CalendarButton title={session.title} startsAt={session.startsAt} durationMin={session.durationMin} meetingUrl={session.meetingUrl} className="rounded-full" />
          </div>
        )}
        {state !== "ended" && (
          <p className="mt-3 flex items-start gap-1.5 text-xs text-sidebar-foreground/70">
            <Clock className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
            {session.meetingUrl
              ? `The class runs on ${meetingProvider(session.meetingUrl)}. Tapping Join opens it in a new tab and marks you present.`
              : "The meeting link will appear here before the class starts."}
          </p>
        )}
      </header>

      {state === "ended" || isStaff ? <Recordings session={session} isStaff={isStaff} /> : null}
      <Register sessionId={id} />
    </div>
  );
}
