import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CalendarClock, Radio, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { cn } from "@/lib/utils.ts";

const QUICK = ["Purpose Hour", "Prayer room", "Testimony time", "Ask me anything", "Late-night talk"];
const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "short", hour: "numeric", minute: "2-digit" });
const initials = (n: string) => n.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join("");

// "Go live" in one step: pick a topic chip or type one, and you're on stage.
function GoLive({ tribes, isStaff, onClose }: { tribes: { _id: Id<"tribes">; name: string }[]; isStaff: boolean; onClose: () => void }) {
  const create = useMutation(api.rooms.rooms.create);
  const navigate = useNavigate();
  const [topic, setTopic] = useState("");
  const [tribe, setTribe] = useState<Id<"tribes"> | "">(isStaff ? "" : tribes[0]?._id ?? "");
  const [later, setLater] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const go = async (title: string) => {
    if (title.trim().length < 3) return;
    setBusy(true);
    try {
      const id = await create({ title: title.trim(), tribeId: tribe || undefined, startsAt: later ? new Date(later).toISOString() : undefined });
      if (later) { toast.success("Room scheduled"); onClose(); } else navigate(`/rooms/${id}?host=1`);
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not start the room");
      setBusy(false);
    }
  };
  return (
    <motion.div initial={{ opacity: 0, y: -8, height: 0 }} animate={{ opacity: 1, y: 0, height: "auto" }} exit={{ opacity: 0, y: -8, height: 0 }}
      className="overflow-hidden">
      <div className="relative mt-5 rounded-3xl border border-white/10 bg-white/[0.06] p-5 text-white sm:p-6">
        <button type="button" onClick={onClose} aria-label="Close" className="absolute right-4 top-4 cursor-pointer rounded-full p-1.5 text-white/60 hover:bg-white/10 hover:text-white"><X className="size-4" /></button>
        <p className="text-sm font-medium text-[#5ee39a]">Go live</p>
        <form onSubmit={(e) => { e.preventDefault(); void go(topic); }} className="mt-2 flex items-center gap-2 border-b border-white/15 pb-2 focus-within:border-[#5ee39a]">
          <label htmlFor="room-topic" className="sr-only">What do you want to talk about?</label>
          <input id="room-topic" autoFocus value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={100} placeholder="What do you want to talk about?"
            className="min-w-0 flex-1 bg-transparent py-2 font-serif text-2xl text-white outline-none placeholder:text-white/35 sm:text-3xl" />
          <button type="submit" disabled={busy || topic.trim().length < 3}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#5ee39a] px-4 py-2 text-sm font-semibold text-[#12061f] transition hover:brightness-110 disabled:cursor-default disabled:opacity-40">
            {later ? "Schedule" : "Go live"} <ArrowRight className="size-4" />
          </button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2">
          {QUICK.map((q) => (
            <button key={q} type="button" disabled={busy} onClick={() => later ? setTopic(q) : void go(q)}
              className="cursor-pointer rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-sm text-white/85 transition hover:border-[#5ee39a]/70 hover:bg-white/10">
              {q}
            </button>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-white/60">
          {tribes.length > 0 && (
            <span className="flex flex-wrap items-center gap-1.5">
              {isStaff && <Chip on={tribe === ""} onClick={() => setTribe("")}>Whole campus</Chip>}
              {tribes.map((t) => <Chip key={t._id} on={tribe === t._id} onClick={() => setTribe(t._id)}>{t.name} tribe</Chip>)}
            </span>
          )}
          {later === null
            ? <button type="button" onClick={() => setLater("")} className="flex cursor-pointer items-center gap-1.5 hover:text-white"><CalendarClock className="size-4" /> Schedule for later</button>
            : <span className="flex items-center gap-2"><CalendarClock className="size-4" />
                <input type="datetime-local" aria-label="Start time" value={later} onChange={(e) => setLater(e.target.value)} className="rounded-lg bg-white/10 px-2 py-1 text-white [color-scheme:dark]" />
                <button type="button" onClick={() => setLater(null)} className="cursor-pointer text-white/50 hover:text-white">Now instead</button></span>}
        </div>
      </div>
    </motion.div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return <button type="button" onClick={onClick} className={cn("cursor-pointer rounded-full px-2.5 py-1 text-xs transition", on ? "bg-white text-[#12061f]" : "bg-white/10 text-white/75 hover:bg-white/15")}>{children}</button>;
}

// Live rooms at the top of the Square, like stories: glowing, pulsing, one tap to drop in.
export default function RoomsStrip() {
  const data = useQuery(api.rooms.rooms.list, {});
  const [open, setOpen] = useState(false);
  if (!data) return null;
  const { live, upcoming, canHost } = data;
  if (!live.length && !upcoming.length && !canHost) return null;

  const next = upcoming[0];
  return (
    <section aria-label="Purpose Rooms" className="relative isolate overflow-hidden rounded-[2rem] bg-[#140822] p-5 text-white shadow-[0_24px_60px_-30px_rgb(60_15_90/0.9)] sm:p-7">
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <motion.div className="absolute -right-24 -top-32 size-[26rem] rounded-full bg-[#7b3fb8] opacity-50 blur-[100px]" animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 10, repeat: Infinity }} />
        <div className="absolute -bottom-32 -left-20 size-[20rem] rounded-full bg-[#2fbf6b] opacity-20 blur-[100px]" />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div aria-hidden className="flex h-12 items-end gap-[3px]">
            {Array.from({ length: 7 }, (_, i) => (
              <motion.span key={i} className="w-1.5 rounded-full bg-gradient-to-t from-[#7b3fb8] to-[#5ee39a]"
                animate={{ height: [10, 18 + ((i * 11) % 28), 10] }} transition={{ duration: 0.9 + i * 0.13, repeat: Infinity, ease: "easeInOut" }} />
            ))}
          </div>
          <div>
            <h2 className="font-serif text-2xl font-semibold sm:text-3xl">Purpose Rooms</h2>
            <p className="text-sm text-white/65">
              {live.length ? `${live.length} live now. Drop in and listen.` : next ? `Next: ${next.title}, ${when(next.startsAt)}` : "Live voice conversations with the campus."}
            </p>
          </div>
        </div>
        {canHost && (
          <button type="button" onClick={() => setOpen((o) => !o)}
            className="flex cursor-pointer items-center gap-2 rounded-full bg-[#5ee39a] px-5 py-3 text-sm font-bold text-[#12061f] shadow-[0_10px_30px_-10px_rgb(94_227_154/0.8)] transition hover:brightness-110">
            <Radio className="size-4" /> {open ? "Close" : "Go live"}
          </button>
        )}
      </div>

      {(live.length > 0 || upcoming.length > 0) && (
        <div className="-mx-1 mt-5 flex gap-3 overflow-x-auto px-1 pb-1 [scrollbar-width:none]">
          {live.map((r) => (
            <Link key={r._id} to={`/rooms/${r._id}`} className="group relative flex w-64 shrink-0 flex-col justify-between overflow-hidden rounded-3xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur transition hover:-translate-y-0.5 hover:bg-white/[0.11]">
              <span className="flex items-center gap-2">
                <span className="relative flex size-2.5"><span className="absolute inline-flex size-full animate-ping rounded-full bg-[#ff4d6d] opacity-75" /><span className="relative inline-flex size-2.5 rounded-full bg-[#ff4d6d]" /></span>
                <span className="text-[11px] font-bold tracking-wider">LIVE{r.tribeName ? ` · ${r.tribeName.toUpperCase()}` : ""}</span>
              </span>
              <p className="mt-3 line-clamp-2 font-serif text-xl font-semibold leading-snug">{r.title}</p>
              <span className="mt-4 flex items-center gap-2">
                <span className="relative flex size-9 items-center justify-center rounded-full bg-gradient-to-br from-[#7b3fb8] to-[#3d1460] text-xs font-bold ring-2 ring-[#5ee39a]">{initials(r.hostName)}</span>
                <span className="truncate text-xs text-white/70">{r.hostName}</span>
                <span className="ml-auto rounded-full bg-white px-3.5 py-1.5 text-xs font-bold text-[#2a0f40] transition group-hover:bg-[#5ee39a]">Join</span>
              </span>
            </Link>
          ))}
          {upcoming.slice(0, 6).map((r) => (
            <Link key={r._id} to={`/rooms/${r._id}`} className="flex w-48 shrink-0 flex-col justify-between rounded-3xl border border-dashed border-white/15 p-4 transition hover:border-white/30 hover:bg-white/[0.04]">
              <span className="flex items-center gap-1.5 text-[11px] font-semibold text-[#5ee39a]"><CalendarClock className="size-3.5" /> {when(r.startsAt)}</span>
              <p className="mt-2 line-clamp-3 text-sm font-semibold leading-snug">{r.title}</p>
              <span className="mt-3 truncate text-xs text-white/50">{r.hostName}</span>
            </Link>
          ))}
        </div>
      )}
      <AnimatePresence>{open && <GoLive tribes={data.hostTribes} isStaff={data.isStaff} onClose={() => setOpen(false)} />}</AnimatePresence>
    </section>
  );
}
