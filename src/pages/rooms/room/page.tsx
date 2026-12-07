import { useEffect, useRef, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useAction, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { LiveKitRoom, RoomAudioRenderer, useDataChannel, useIsSpeaking, useLocalParticipant, useParticipants, useRoomContext } from "@livekit/components-react";
import type { Participant } from "livekit-client";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, Hand, Headphones, LogOut, Mic, MicOff, Radio, Share2, UserMinus, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import RequireAuth from "@/components/require-auth.tsx";
import { cn } from "@/lib/utils.ts";

const msg = (e: unknown, fallback: string) => (e instanceof ConvexError ? (e.data as { message: string }).message : fallback);
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("") || "?";
const HUES = ["#7b3fb8", "#2f9e6b", "#c0487a", "#3d6fd1", "#c77b2a", "#5a2390", "#1f8a8a"];
const hue = (s: string) => HUES[[...s].reduce((a, c) => a + c.charCodeAt(0), 0) % HUES.length];
const REACTIONS = ["🙏", "🔥", "❤️", "👏", "🙌", "😂"];

type Info = NonNullable<ReturnType<typeof useInfo>>;
function useInfo(roomId: Id<"audioRooms">) { return useQuery(api.rooms.rooms.get, { roomId }); }

// A face on stage: ripples outward while they talk.
function Speaker({ p, host, onClick, menu }: { p: Participant; host: boolean; onClick?: () => void; menu?: React.ReactNode }) {
  const speaking = useIsSpeaking(p);
  const name = p.name || "Guest";
  return (
    <div className="relative flex flex-col items-center gap-2">
      <button type="button" onClick={onClick} disabled={!onClick} className="relative cursor-pointer disabled:cursor-default" aria-label={name}>
        <AnimatePresence>
          {speaking && [0, 1].map((i) => (
            <motion.span key={i} aria-hidden className="absolute inset-0 rounded-full border-2 border-[#5ee39a]"
              initial={{ scale: 1, opacity: 0.7 }} animate={{ scale: 1.55, opacity: 0 }} exit={{ opacity: 0 }}
              transition={{ duration: 1.4, repeat: Infinity, delay: i * 0.7, ease: "easeOut" }} />
          ))}
        </AnimatePresence>
        <span className={cn("relative flex size-24 items-center justify-center rounded-full text-2xl font-bold text-white shadow-[0_10px_40px_-10px_rgb(123_63_184/0.8)] ring-2 transition sm:size-28 sm:text-3xl",
          speaking ? "ring-[#5ee39a] ring-offset-4 ring-offset-[#1a0b2b]" : "ring-white/15")} style={{ background: `linear-gradient(145deg, ${hue(name)}, #1d0b2e)` }}>
          {initials(name)}
        </span>
        {!p.isMicrophoneEnabled && <span className="absolute bottom-0 right-0 flex size-7 items-center justify-center rounded-full bg-[#2a1640] text-white/70 ring-2 ring-[#1a0b2b]"><MicOff className="size-3.5" /></span>}
        {host && <span className="absolute -top-1 left-1/2 -translate-x-1/2 rounded-full bg-[#5ee39a] px-2 py-0.5 text-[10px] font-bold text-[#12061f]">HOST</span>}
      </button>
      <span className="max-w-28 truncate text-base font-semibold text-white">{name.split(" ")[0]}</span>
      {menu}
    </div>
  );
}

function Listener({ p, onClick, menu }: { p: Participant; onClick?: () => void; menu?: React.ReactNode }) {
  const name = p.name || "Guest";
  return (
    <div className="relative flex flex-col items-center gap-1.5">
      <button type="button" onClick={onClick} disabled={!onClick} className="flex size-12 cursor-pointer items-center justify-center rounded-full text-sm font-semibold text-white ring-1 ring-white/10 disabled:cursor-default" style={{ background: `linear-gradient(145deg, ${hue(name)}aa, #1d0b2e)` }}>
        {initials(name)}
      </button>
      <span className="max-w-16 truncate text-[11px] text-white/60">{name.split(" ")[0]}</span>
      {menu}
    </div>
  );
}

type Burst = { id: number; emoji: string; x: number };

// A soft sound wave that moves while anyone on stage is talking.
function Wave() {
  const people = useParticipants();
  const talking = people.some((p) => p.isSpeaking);
  return (
    <div aria-hidden className="flex h-10 w-full items-center justify-center gap-1">
      {Array.from({ length: 28 }, (_, i) => (
        <motion.span key={i} className="w-1 rounded-full bg-gradient-to-t from-[#7b3fb8] to-[#5ee39a]"
          animate={{ height: talking ? [6, 10 + ((i * 7) % 26), 6] : 4, opacity: talking ? 1 : 0.35 }}
          transition={{ duration: 0.6 + (i % 5) * 0.12, repeat: Infinity, ease: "easeInOut" }} />
      ))}
    </div>
  );
}

function Stage({ info, onLeave }: { info: Info; onLeave: () => void }) {
  const people = useParticipants();
  const room = useRoomContext();
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  const raise = useMutation(api.rooms.rooms.raiseHand);
  const setSpeaker = useAction(api.rooms.token.setSpeaker);
  const remove = useAction(api.rooms.token.remove);
  const close = useAction(api.rooms.token.close);
  const [picked, setPicked] = useState<string | null>(null);
  const [bursts, setBursts] = useState<Burst[]>([]);
  const n = useRef(0);

  const pop = (emoji: string) => {
    const id = ++n.current;
    setBursts((b) => [...b.slice(-25), { id, emoji, x: 10 + Math.random() * 80 }]);
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 2600);
  };
  const { send } = useDataChannel("reactions", (m) => pop(new TextDecoder().decode(m.payload)));
  const react = (emoji: string) => { pop(emoji); void send(new TextEncoder().encode(emoji), { reliable: false }).catch(() => {}); };

  const stageIds = new Set([info.hostId as string, ...info.speakerIds.map(String)]);
  const onStage = people.filter((p) => stageIds.has(p.identity));
  const audience = people.filter((p) => !stageIds.has(p.identity));

  useEffect(() => { if (!info.canSpeak && isMicrophoneEnabled) void localParticipant.setMicrophoneEnabled(false); }, [info.canSpeak, isMicrophoneEnabled, localParticipant]);
  useEffect(() => { void room.startAudio().catch(() => {}); }, [room]);

  const act = async (fn: () => Promise<unknown>, ok?: string) => { try { await fn(); if (ok) toast.success(ok); } catch (e) { toast.error(msg(e, "That did not work. Try again.")); } setPicked(null); };
  const menu = (p: Participant, staged: boolean) => info.canModerate && picked === p.identity && p.identity !== info.me && (
    <div className="absolute top-full z-20 mt-2 w-48 rounded-2xl border border-white/10 bg-[#241238] p-1 text-left text-sm text-white shadow-2xl">
      <button type="button" className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 hover:bg-white/10" onClick={() => void act(() => setSpeaker({ roomId: info._id, userId: p.identity as Id<"users">, speak: !staged }))}>
        {staged ? <><UserMinus className="size-4" /> Move to audience</> : <><UserPlus className="size-4" /> Invite to speak</>}
      </button>
      <button type="button" className="flex w-full cursor-pointer items-center gap-2 rounded-xl px-3 py-2 text-[#ff8fa3] hover:bg-white/10" onClick={() => void act(() => remove({ roomId: info._id, userId: p.identity as Id<"users"> }), "Removed")}>
        <X className="size-4" /> Remove from room
      </button>
    </div>
  );

  return (
    <div className="relative">
      {/* Floating reactions */}
      <div aria-hidden className="pointer-events-none absolute inset-x-0 bottom-24 top-0 z-30 overflow-hidden">
        <AnimatePresence>
          {bursts.map((b) => (
            <motion.span key={b.id} className="absolute bottom-0 text-4xl" style={{ left: `${b.x}%` }}
              initial={{ y: 0, opacity: 0, scale: 0.6 }} animate={{ y: -320, opacity: [0, 1, 1, 0], scale: [0.6, 1.2, 1, 0.9], x: [0, 12, -10, 6] }}
              exit={{ opacity: 0 }} transition={{ duration: 2.5, ease: "easeOut" }}>{b.emoji}</motion.span>
          ))}
        </AnimatePresence>
      </div>

      <div className="flex flex-wrap justify-center gap-x-8 gap-y-10 px-2 py-8">
        {onStage.map((p) => <Speaker key={p.identity} p={p} host={p.identity === info.hostId} onClick={info.canModerate ? () => setPicked(picked === p.identity ? null : p.identity) : undefined} menu={menu(p, true)} />)}
      </div>

      <Wave />

      {audience.length > 0 && (
        <div className="mt-8 rounded-3xl bg-white/[0.04] p-5">
          <p className="mb-4 flex items-center justify-center gap-2 text-xs font-semibold tracking-wider text-white/50"><Headphones className="size-3.5" /> LISTENING · {audience.length}</p>
          <div className="flex flex-wrap justify-center gap-5">
            {audience.map((p) => <Listener key={p.identity} p={p} onClick={info.canModerate ? () => setPicked(picked === p.identity ? null : p.identity) : undefined} menu={menu(p, false)} />)}
          </div>
        </div>
      )}

      {info.canModerate && info.hands.length > 0 && (
        <div className="mt-6 space-y-2">
          {info.hands.map((h) => (
            <motion.div key={h.userId} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-3 rounded-2xl bg-white/[0.07] px-4 py-3 text-white">
              <span className="text-xl">✋</span>
              <span className="flex-1 text-sm"><strong>{h.name}</strong> wants to speak</span>
              <button type="button" className="cursor-pointer rounded-full bg-[#5ee39a] px-3.5 py-1.5 text-xs font-bold text-[#12061f] hover:brightness-110" onClick={() => void act(() => setSpeaker({ roomId: info._id, userId: h.userId, speak: true }), `${h.name} is on stage`)}>Bring up</button>
              <button type="button" aria-label="Dismiss" className="cursor-pointer rounded-full p-1.5 text-white/50 hover:bg-white/10 hover:text-white" onClick={() => void act(() => setSpeaker({ roomId: info._id, userId: h.userId, speak: false }))}><X className="size-4" /></button>
            </motion.div>
          ))}
        </div>
      )}

      {/* Control dock */}
      <div className="h-28" />
      <div className="fixed inset-x-0 bottom-0 z-40 px-3 pb-[max(env(safe-area-inset-bottom),0.75rem)] pt-3">
        <div className="mx-auto flex max-w-2xl items-center gap-2 rounded-full border border-white/10 bg-[#0d0517]/85 p-2 shadow-[0_-10px_40px_rgb(0_0_0/0.4)] backdrop-blur-xl">
          <button type="button" onClick={onLeave} className="flex cursor-pointer items-center gap-1.5 rounded-full px-3 py-2.5 text-sm font-medium text-white/80 hover:bg-white/10"><LogOut className="size-4" /><span className="hidden sm:inline">Leave quietly</span></button>
          <div className="flex flex-1 justify-center gap-0.5 overflow-hidden">
            {REACTIONS.map((r) => <button key={r} type="button" onClick={() => react(r)} aria-label={`React ${r}`} className="cursor-pointer rounded-full p-1 text-lg sm:p-1.5 sm:text-xl transition hover:scale-125 hover:bg-white/10 active:scale-95">{r}</button>)}
          </div>
          {info.canSpeak ? (
            <button type="button" onClick={() => void localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled).catch(() => toast.error("Allow microphone access to speak"))} aria-label={isMicrophoneEnabled ? "Mute" : "Unmute"}
              className={cn("flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full transition", isMicrophoneEnabled ? "bg-[#5ee39a] text-[#12061f]" : "bg-white/10 text-white hover:bg-white/20")}>
              {isMicrophoneEnabled ? <Mic className="size-5" /> : <MicOff className="size-5" />}
            </button>
          ) : (
            <button type="button" onClick={() => void act(() => raise({ roomId: info._id, up: !info.myHandUp }), info.myHandUp ? undefined : "Hand raised. The host can bring you up.")} aria-label={info.myHandUp ? "Lower hand" : "Raise hand"}
              className={cn("flex size-12 shrink-0 cursor-pointer items-center justify-center rounded-full transition", info.myHandUp ? "bg-[#ffd166] text-[#12061f]" : "bg-white/10 text-white hover:bg-white/20")}>
              <Hand className="size-5" />
            </button>
          )}
          {info.canModerate && (
            <button type="button" onClick={() => { if (window.confirm("End this room for everyone?")) void act(() => close({ roomId: info._id }), "Room ended"); }}
              className="shrink-0 cursor-pointer rounded-full bg-[#ff4d6d] px-4 py-3 text-sm font-semibold text-white hover:brightness-110">End</button>
          )}
        </div>
      </div>
      <RoomAudioRenderer />
    </div>
  );
}

function Room() {
  const { roomId } = useParams<{ roomId: Id<"audioRooms"> }>();
  const [params] = useSearchParams();
  const info = useInfo(roomId!);
  const join = useAction(api.rooms.token.join);
  const start = useMutation(api.rooms.rooms.start);
  const [ticket, setTicket] = useState<{ serverUrl: string; token: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const autoJoined = useRef(false);

  const enter = async () => { setBusy(true); try { setTicket(await join({ roomId: roomId! })); } catch (e) { toast.error(msg(e, "Could not join the room")); } finally { setBusy(false); } };
  // The host lands straight on stage after going live.
  useEffect(() => { if (info?.status === "live" && params.get("host") && !autoJoined.current) { autoJoined.current = true; void enter(); } /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [info?.status]);
  // A role change (brought up, sent back) needs a fresh pass.
  const canSpeak = info?.canSpeak;
  useEffect(() => { if (ticket && canSpeak !== undefined) void join({ roomId: roomId! }).then(setTicket).catch(() => {}); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [canSpeak]);
  useEffect(() => { if (info?.status === "ended") setTicket(null); }, [info?.status]);

  const share = async () => {
    const url = window.location.origin + `/rooms/${roomId}`;
    try { if (navigator.share) await navigator.share({ title: info?.title, url }); else { await navigator.clipboard.writeText(url); toast.success("Link copied"); } } catch { /* cancelled */ }
  };

  if (info === undefined) return <div className="min-h-[70vh] animate-pulse bg-[#1a0b2b]" />;

  return (
    <div className="fixed inset-0 z-[60] isolate overflow-y-auto overflow-x-hidden bg-[#140822] text-white">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <motion.div className="absolute left-1/2 top-[-12rem] size-[46rem] -translate-x-1/2 rounded-full bg-[#7b3fb8] opacity-45 blur-[130px]" animate={{ scale: [1, 1.12, 1] }} transition={{ duration: 12, repeat: Infinity }} />
        <div className="absolute inset-0 bg-[radial-gradient(rgb(255_255_255/0.06)_1px,transparent_1px)] [background-size:24px_24px] [mask-image:radial-gradient(ellipse_at_top,black,transparent_70%)]" />
        <motion.div className="absolute -bottom-40 -right-40 size-[30rem] rounded-full bg-[#2fbf6b] opacity-20 blur-[120px]" animate={{ x: [0, -60, 0] }} transition={{ duration: 16, repeat: Infinity }} />
      </div>

      <div className="mx-auto flex min-h-full max-w-3xl flex-col px-4 pb-10 pt-5">
        <div className="flex items-center justify-between">
          <Link to="/square" aria-label="Back to the Square" className="flex size-10 items-center justify-center rounded-full bg-white/10 text-white/80 hover:bg-white/15 hover:text-white"><ArrowLeft className="size-5" /></Link>
          <button type="button" onClick={() => void share()} className="flex cursor-pointer items-center gap-2 rounded-full bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/15"><Share2 className="size-4" /> Invite</button>
        </div>

        <header className="mt-8 space-y-3 text-center">
          <p className="flex flex-wrap items-center justify-center gap-2 text-xs font-bold tracking-wider">
            {info.status === "live"
              ? <span className="flex items-center gap-1.5 rounded-full bg-[#ff4d6d] px-2.5 py-1"><span className="size-1.5 animate-pulse rounded-full bg-white" /> LIVE</span>
              : <span className="rounded-full bg-white/10 px-2.5 py-1 text-white/80">{info.status === "ended" ? "ENDED" : new Date(info.startsAt).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" }).toUpperCase()}</span>}
            {info.tribeName && <span className="text-white/50">{info.tribeName.toUpperCase()} TRIBE</span>}
          </p>
          <h1 className="mx-auto max-w-2xl text-balance font-serif text-4xl font-semibold leading-[1.05] sm:text-6xl">{info.title}</h1>
          <p className="text-sm text-white/55">with {info.hostName}</p>
        </header>

        <div className="mt-10 flex flex-1 flex-col">
          {info.status === "live" && ticket ? (
            <LiveKitRoom serverUrl={ticket.serverUrl} token={ticket.token} connect audio={false} video={false} onDisconnected={() => setTicket(null)}
              onError={() => toast.error("Lost connection. Tap Join to come back in.")}>
              <Stage info={info} onLeave={() => setTicket(null)} />
            </LiveKitRoom>
          ) : info.status === "live" ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-7 py-10 text-center">
              <div className="relative flex size-28 items-center justify-center">
                {[0, 1, 2].map((i) => <motion.span key={i} className="absolute inset-0 rounded-full border border-[#5ee39a]/60" animate={{ scale: [1, 1.9], opacity: [0.6, 0] }} transition={{ duration: 2.4, repeat: Infinity, delay: i * 0.8 }} />)}
                <span className="flex size-28 items-center justify-center rounded-full bg-gradient-to-br from-[#7b3fb8] to-[#3d1460] shadow-[0_0_60px_rgb(123_63_184/0.6)]"><Radio className="size-10" /></span>
              </div>
              <p className="max-w-sm text-white/70">You'll join as a listener. Raise your hand any time to speak.</p>
              <button type="button" disabled={busy} onClick={() => void enter()} className="cursor-pointer rounded-full bg-[#5ee39a] px-8 py-3.5 text-base font-bold text-[#12061f] shadow-[0_10px_30px_-8px_rgb(94_227_154/0.7)] transition hover:brightness-110 disabled:opacity-60">
                {busy ? "Joining…" : "Join the room"}
              </button>
            </div>
          ) : info.status === "scheduled" ? (
            <div className="rounded-3xl border border-white/10 bg-white/[0.04] p-10 text-center">
              <p className="text-white/70">This room starts {new Date(info.startsAt).toLocaleString("en-GB", { weekday: "long", hour: "numeric", minute: "2-digit" })}. Come back then.</p>
              {info.canModerate && <button type="button" className="mt-5 cursor-pointer rounded-full bg-[#5ee39a] px-6 py-3 font-bold text-[#12061f]" onClick={() => void start({ roomId: roomId! }).then(() => enter())}>Start it now</button>}
            </div>
          ) : (
            <p className="rounded-3xl border border-white/10 bg-white/[0.04] p-10 text-center text-white/60">This room has ended. Thanks for being part of it.</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function RoomPage() {
  return <RequireAuth><Room /></RequireAuth>;
}
