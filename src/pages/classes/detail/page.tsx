import { Link, useParams } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ArrowLeft, Clock, Film, Trash2 } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";
import Register from "./register.tsx";
import LinkJoin from "./link-join.tsx";

const CARD = "rounded-2xl border border-foreground/10 bg-card/60 p-6 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl";

function Recordings({ sessionId, isStaff }: { sessionId: Id<"sessions">; isStaff: boolean }) {
  const list = useQuery(api.live.classroom.recordings, { sessionId });
  const remove = useMutation(api.live.classroom.deleteRecording);
  if (!list || list.length === 0) return null;
  return (
    <div className={cn(CARD, "space-y-4")}>
      <p className="flex items-center gap-2 font-semibold"><Film className="size-4 text-primary" /> Class recordings</p>
      {list.map((r) => (
        <div key={r._id} className="space-y-2">
          {r.url ? <video controls preload="metadata" src={r.url} className="aspect-video w-full rounded-xl bg-black" /> : <p className="text-sm text-muted-foreground">This recording is no longer available.</p>}
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>Recorded {new Date(r.recordedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} · {Math.max(1, Math.round(r.durationSec / 60))} min</span>
            {isStaff && (
              <Button size="sm" variant="ghost" onClick={() => void remove({ recordingId: r._id })}><Trash2 className="size-3.5" /> Delete</Button>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ClassDetailPage() {
  const { sessionId } = useParams();
  const id = sessionId as Id<"sessions">;
  const session = useQuery(api.live.sessions.getSession, { sessionId: id });
  const { isStaff } = useViewer();

  if (session === undefined) return <Skeleton className="h-60 w-full" />;
  if (session === null) return <p>This class is not available to you.</p>;

  const start = new Date(session.startsAt);
  const end = new Date(start.getTime() + session.durationMin * 60000);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link to="/classes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" /> Timetable
      </Link>
      <div>
        <h1 className="text-3xl font-semibold">{session.title}</h1>
        <p className="text-muted-foreground">
          {start.toLocaleString([], { dateStyle: "full", timeStyle: "short" })} to {end.toLocaleTimeString([], { timeStyle: "short" })} with {session.lecturerName}
        </p>
        {session.notes && <p className="mt-2">{session.notes}</p>}
      </div>
      {session.meetingUrl ? (
        <LinkJoin sessionId={id} meetingUrl={session.meetingUrl} isStaff={isStaff} className={cn(CARD, "space-y-3")} />
      ) : (
        <div className={cn(CARD, "flex items-start gap-2 text-sm text-muted-foreground")}>
          <Clock className="mt-0.5 size-4 shrink-0" />
          The meeting link for this class will appear here before it starts.
        </div>
      )}
      <Recordings sessionId={id} isStaff={isStaff} />
      <Register sessionId={id} />
    </div>
  );
}
