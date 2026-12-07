import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useAction, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { LiveKitRoom, RoomAudioRenderer, StartAudio, useIsSpeaking, useLocalParticipant, useParticipants } from "@livekit/components-react";
import type { Participant } from "livekit-client";
import { ArrowLeft, Hand, LogOut, Mic, MicOff, Radio, UserMinus, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";

const msg = (e: unknown, fallback: string) => (e instanceof ConvexError ? (e.data as { message: string }).message : fallback);
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";

function Avatar({ p, big, host, onClick, menu }: { p: Participant; big?: boolean; host?: boolean; onClick?: () => void; menu?: React.ReactNode }) {
  const speaking = useIsSpeaking(p);
  const muted = !p.isMicrophoneEnabled;
  const name = p.name || "Guest";
  return (
    <div className="relative flex flex-col items-center gap-1.5 text-center">
      <button type="button" onClick={onClick} disabled={!onClick} className={cn("relative flex items-center justify-center rounded-[38%] font-semibold text-white transition disabled:cursor-default",
        big ? "size-20 text-xl sm:size-24" : "size-14 text-base",
        "bg-[linear-gradient(145deg,#7b3fb8,#3d1460)]",
        speaking && "ring-4 ring-[#5ee39a] ring-offset-2 ring-offset-background")}>
        {initials(name)}
        {big && muted && <span className="absolute -bottom-1 -right-1 flex size-7 items-center justify-center rounded-full bg-background text-muted-foreground shadow"><MicOff className="size-3.5" /></span>}
      </button>
      <span className={cn("max-w-24 truncate", big ? "text-sm font-medium" : "text-xs text-muted-foreground")}>{host && "🎙 "}{name}</span>
      {menu}
    </div>
  );
}

type Info = NonNullable<ReturnType<typeof useRoomInfo>>;
function useRoomInfo(roomId: Id<"audioRooms">) { return useQuery(api.rooms.rooms.get, { roomId }); }

function Stage({ info, onLeave }: { info: Info; onLeave: () => void }) {
  const people = useParticipants();
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  const raise = useMutation(api.rooms.rooms.raiseHand);
  const setSpeaker = useAction(api.rooms.token.setSpeaker);
  const remove = useAction(api.rooms.token.remove);
  const close = useAction(api.rooms.token.close);
  const [picked, setPicked] = useState<string | null>(null);
  const speakerSet = new Set([info.hostId as string, ...info.speakerIds.map(String)]);
  const onStage = people.filter((p) => speakerSet.has(p.identity));
  const audience = people.filter((p) => !speakerSet.has(p.identity));

  // When the host brings me on stage, my permission changes: turn the mic off until I choose to speak.
  useEffect(() => { if (!info.canSpeak && isMicrophoneEnabled) void localParticipant.setMicrophoneEnabled(false); }, [info.canSpeak, isMicrophoneEnabled, localParticipant]);

  const act = async (fn: () => Promise<unknown>, ok?: string) => { try { await fn(); if (ok) toast.success(ok); } catch (e) { toast.error(msg(e, "That did not work. Try again.")); } setPicked(null); };
  const modMenu = (p: Participant, onStageNow: boolean) => info.canModerate && picked === p.identity && p.identity !== info.me && (
    <div className="absolute top-full z-10 mt-1 w-44 rounded-xl border bg-popover p-1 text-left text-sm shadow-lg">
      <button type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-secondary" onClick={() => void act(() => setSpeaker({ roomId: info._id, userId: p.identity as Id<"users">, speak: !onStageNow }))}>
        {onStageNow ? <><UserMinus className="size-4" /> Move to audience</> : <><UserPlus className="size-4" /> Invite to speak</>}
      </button>
      <button type="button" className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-red-600 hover:bg-secondary" onClick={() => void act(() => remove({ roomId: info._id, userId: p.identity as Id<"users"> }), "Removed from the room")}>
        <X className="size-4" /> Remove from room
      </button>
    </div>
  );

  return (
    <div className="space-y-6">
      <section className="rounded-3xl border bg-card p-5">
        <p className="mb-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">On stage</p>
        <div className="grid grid-cols-3 gap-5 sm:grid-cols-4 md:grid-cols-5">
          {onStage.map((p) => <Avatar key={p.identity} p={p} big host={p.identity === info.hostId} onClick={info.canModerate ? () => setPicked(picked === p.identity ? null : p.identity) : undefined} menu={modMenu(p, true)} />)}
        </div>
      </section>
      {audience.length > 0 && (
        <section className="space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Listening · {audience.length}</p>
          <div className="grid grid-cols-4 gap-4 sm:grid-cols-6 md:grid-cols-8">
            {audience.map((p) => <Avatar key={p.identity} p={p} onClick={info.canModerate ? () => setPicked(picked === p.identity ? null : p.identity) : undefined} menu={modMenu(p, false)} />)}
          </div>
        </section>
      )}
      {info.canModerate && info.hands.length > 0 && (
        <section className="rounded-2xl border border-amber-300/60 bg-amber-50 p-4 dark:bg-amber-500/10">
          <p className="mb-2 flex items-center gap-2 text-sm font-semibold"><Hand className="size-4" /> Raised hands</p>
          <ul className="space-y-2">
            {info.hands.map((h) => (
              <li key={h.userId} className="flex items-center justify-between gap-2 text-sm">
                <span>{h.name}</span>
                <span className="flex gap-2">
                  <Button size="sm" onClick={() => void act(() => setSpeaker({ roomId: info._id, userId: h.userId, speak: true }), `${h.name} is on stage`)}>Invite to speak</Button>
                  <Button size="sm" variant="ghost" aria-label="Dismiss" onClick={() => void act(() => setSpeaker({ roomId: info._id, userId: h.userId, speak: false }))}><X className="size-4" /></Button>
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Controls */}
      <div className="sticky bottom-20 z-10 flex items-center justify-between gap-3 rounded-full border bg-background/95 p-2 shadow-lg backdrop-blur md:bottom-4">
        <Button variant="ghost" className="rounded-full" onClick={onLeave}><LogOut className="size-4" /> Leave quietly</Button>
        <div className="flex items-center gap-2">
          {info.canSpeak ? (
            <Button className="rounded-full" variant={isMicrophoneEnabled ? "default" : "secondary"} onClick={() => void localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled).catch(() => toast.error("Allow microphone access to speak"))}>
              {isMicrophoneEnabled ? <><Mic className="size-4" /> Mute</> : <><MicOff className="size-4" /> Unmute</>}
            </Button>
          ) : (
            <Button className="rounded-full" variant={info.myHandUp ? "default" : "secondary"} onClick={() => void act(() => raise({ roomId: info._id, up: !info.myHandUp }), info.myHandUp ? undefined : "Hand raised. The host will invite you up.")}>
              <Hand className="size-4" /> {info.myHandUp ? "Lower hand" : "Raise hand"}
            </Button>
          )}
          {info.canModerate && <Button variant="destructive" className="rounded-full" onClick={() => { if (confirm("End this room for everyone?")) void act(() => close({ roomId: info._id }), "Room ended"); }}>End room</Button>}
        </div>
      </div>
      <RoomAudioRenderer />
    </div>
  );
}

export default function RoomPage() {
  const { roomId } = useParams<{ roomId: Id<"audioRooms"> }>();
  const info = useRoomInfo(roomId!);
  const join = useAction(api.rooms.token.join);
  const start = useMutation(api.rooms.rooms.start);
  const [ticket, setTicket] = useState<{ serverUrl: string; token: string } | null>(null);
  const [busy, setBusy] = useState(false);

  // If my role changes (brought on stage or sent back), get a fresh pass so the change takes effect.
  const canSpeak = info?.canSpeak;
  useEffect(() => { if (ticket && canSpeak !== undefined) void join({ roomId: roomId! }).then(setTicket).catch(() => {}); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [canSpeak]);
  useEffect(() => { if (info?.status === "ended") setTicket(null); }, [info?.status]);

  if (info === undefined) return <p className="p-8 text-muted-foreground">Loading…</p>;
  const enter = async () => { setBusy(true); try { setTicket(await join({ roomId: roomId! })); } catch (e) { toast.error(msg(e, "Could not join the room")); } finally { setBusy(false); } };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6 pb-32">
      <Link to="/rooms" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All rooms</Link>
      <header className="space-y-1">
        <p className="flex items-center gap-2 text-sm">
          {info.status === "live" ? <span className="inline-flex items-center gap-1.5 rounded-full bg-red-500 px-2.5 py-0.5 text-xs font-semibold text-white"><span className="size-1.5 animate-pulse rounded-full bg-white" /> LIVE</span>
            : <span className="rounded-full bg-secondary px-2.5 py-0.5 text-xs font-medium">{info.status === "ended" ? "Ended" : `Starts ${new Date(info.startsAt).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}`}</span>}
          {info.tribeName && <span className="text-muted-foreground">{info.tribeName} tribe</span>}
        </p>
        <h1 className="text-3xl font-semibold">{info.title}</h1>
        {info.description && <p className="text-muted-foreground">{info.description}</p>}
        <p className="text-sm text-muted-foreground">Hosted by {info.hostName}</p>
      </header>

      {info.status === "live" && ticket ? (
        <LiveKitRoom serverUrl={ticket.serverUrl} token={ticket.token} connect audio={false} video={false} onDisconnected={() => setTicket(null)}
          onError={() => toast.error("Lost connection to the room. Tap Join to reconnect.")}>
          <StartAudio label="Tap to hear the room" className="mb-4 w-full rounded-full bg-primary px-4 py-3 text-sm font-semibold text-primary-foreground" />
          <Stage info={info} onLeave={() => setTicket(null)} />
        </LiveKitRoom>
      ) : info.status === "live" ? (
        <div className="flex flex-col items-center gap-4 rounded-3xl bg-[linear-gradient(145deg,#2a0f40,#5a2390)] p-10 text-center text-white">
          <Radio className="size-10 text-[#5ee39a]" />
          <p className="text-lg">This room is live. Join to listen. You can raise your hand to speak.</p>
          <Button size="lg" className="rounded-full bg-[#5ee39a] text-[#12061f] hover:bg-[#5ee39a]/90" disabled={busy} onClick={() => void enter()}>{busy ? "Joining…" : "Join room"}</Button>
        </div>
      ) : info.status === "scheduled" ? (
        <div className="rounded-3xl border border-dashed p-8 text-center">
          <p className="text-muted-foreground">This room hasn't started yet. Come back at the start time.</p>
          {info.canModerate && <Button className="mt-4" onClick={() => void start({ roomId: roomId! }).then(() => enter())}>Start the room now</Button>}
        </div>
      ) : (
        <p className="rounded-3xl border border-dashed p-8 text-center text-muted-foreground">This room has ended.</p>
      )}
    </div>
  );
}
