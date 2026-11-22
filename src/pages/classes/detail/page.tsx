import { lazy, Suspense, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAction as useConvexAction, useMutation, useQuery } from "convex/react";
import { ArrowLeft, Camera, Clock, Film, Mic, Trash2, UserRound, Video } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/hooks/use-action.ts";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";
import Register from "./register.tsx";
import LinkJoin from "./link-join.tsx";
import type { JoinMode, Ticket } from "../live/_components/live-room.tsx";

// The video library is large, so it only loads when someone actually joins.
const LiveRoom = lazy(() => import("../live/_components/live-room.tsx"));

const MODES: { value: JoinMode; label: string; hint: string; icon: typeof Camera }[] = [
  { value: "camera", label: "Camera", hint: "Show your face", icon: Camera },
  { value: "avatar", label: "Avatar", hint: "Private, low data", icon: UserRound },
  { value: "audio", label: "Audio only", hint: "Lowest data", icon: Mic },
];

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
  const getTicket = useConvexAction(api.live.token.joinTicket);
  const [mode, setMode] = useState<JoinMode>("camera");
  const [ticket, setTicket] = useState<Ticket | null>(null);
  const [joining, setJoining] = useState(false);

  if (session === undefined) return <Skeleton className="h-60 w-full" />;
  if (session === null) return <p>This class is not available to you.</p>;

  const join = async () => {
    setJoining(true);
    try {
      // Attendance is recorded on the server when the pass is issued.
      setTicket(await getTicket({ sessionId: id, mode }));
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setJoining(false);
    }
  };

  const start = new Date(session.startsAt);
  const end = new Date(start.getTime() + session.durationMin * 60000);

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {ticket && (
        <Suspense fallback={<div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950 text-white"><Spinner /> <span className="pl-2">Opening the classroom...</span></div>}>
          <LiveRoom sessionId={id} title={session.title} ticket={ticket} mode={mode} onLeave={() => setTicket(null)} />
        </Suspense>
      )}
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
      <div className={cn(CARD, "space-y-3")}>
        <p className="font-semibold">How would you like to appear?</p>
        <div className="grid gap-2 sm:grid-cols-3">
          {MODES.map(({ value, label, hint, icon: Icon }) => (
            <button
              key={value}
              type="button"
              onClick={() => setMode(value)}
              aria-pressed={mode === value}
              className={cn(
                "flex cursor-pointer flex-col items-start gap-1 rounded-xl border p-3 text-left",
                mode === value ? "border-primary bg-secondary" : "hover:bg-muted",
              )}
            >
              <Icon className="size-5 text-primary" />
              <span className="font-medium">{label}</span>
              <span className="text-xs text-muted-foreground">{hint}</span>
            </button>
          ))}
        </div>
        <Button size="lg" className="w-full" onClick={() => void join()} disabled={joining}>
          {joining ? <Spinner /> : <Video className="size-4" />} {isStaff ? "Start or join class" : "Join class"}
        </Button>
        <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
          <Clock className="mt-0.5 size-3.5 shrink-0" />
          The classroom opens 15 minutes before the start. Your browser will ask to use your camera and microphone. You join muted and can unmute when you want to speak.
        </p>
      </div>
      )}
      <Recordings sessionId={id} isStaff={isStaff} />
      <Register sessionId={id} />
    </div>
  );
}
