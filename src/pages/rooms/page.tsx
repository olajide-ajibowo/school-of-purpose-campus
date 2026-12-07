import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { CalendarClock, Mic, Plus, Radio, Users } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog.tsx";

type RoomCard = { _id: Id<"audioRooms">; title: string; description: string | null; hostName: string; status: string; startsAt: string; tribeName: string | null };

const when = (iso: string) => new Date(iso).toLocaleString("en-GB", { weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });

function NewRoom({ tribes, isStaff }: { tribes: { _id: Id<"tribes">; name: string }[]; isStaff: boolean }) {
  const create = useMutation(api.rooms.rooms.create);
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState("");
  const [about, setAbout] = useState("");
  const [later, setLater] = useState("");
  const [tribe, setTribe] = useState<string>(isStaff ? "" : tribes[0]?._id ?? "");
  const [busy, setBusy] = useState(false);
  const submit = async () => {
    setBusy(true);
    try {
      const id = await create({ title, description: about || undefined, startsAt: later ? new Date(later).toISOString() : undefined, tribeId: (tribe || undefined) as Id<"tribes"> | undefined });
      setOpen(false);
      if (later) toast.success("Room scheduled");
      else navigate(`/rooms/${id}`);
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not create the room");
    } finally { setBusy(false); }
  };
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button><Plus className="size-4" /> Start a room</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Start a Purpose Room</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><label htmlFor="room-title" className="text-sm font-medium">Topic</label>
            <Input id="room-title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Finding purpose in your twenties" maxLength={100} /></div>
          <div className="space-y-1.5"><label htmlFor="room-about" className="text-sm font-medium">What it's about <span className="font-normal text-muted-foreground">(optional)</span></label>
            <Textarea id="room-about" value={about} onChange={(e) => setAbout(e.target.value)} rows={2} maxLength={500} /></div>
          {(tribes.length > 0) && (
            <div className="space-y-1.5"><label htmlFor="room-who" className="text-sm font-medium">Who can join</label>
              <select id="room-who" value={tribe} onChange={(e) => setTribe(e.target.value)} className="h-10 w-full rounded-md border bg-background px-3 text-sm">
                {isStaff && <option value="">Everyone on campus</option>}
                {tribes.map((t) => <option key={t._id} value={t._id}>{t.name} tribe only</option>)}
              </select></div>
          )}
          <div className="space-y-1.5"><label htmlFor="room-when" className="text-sm font-medium">Start later <span className="font-normal text-muted-foreground">(leave empty to go live now)</span></label>
            <Input id="room-when" type="datetime-local" value={later} onChange={(e) => setLater(e.target.value)} /></div>
        </div>
        <DialogFooter><Button onClick={() => void submit()} disabled={busy || title.trim().length < 3}>{later ? "Schedule room" : "Go live now"}</Button></DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Card({ r, live }: { r: RoomCard; live?: boolean }) {
  return (
    <Link to={`/rooms/${r._id}`} className={live
      ? "group relative block overflow-hidden rounded-3xl bg-[linear-gradient(145deg,#2a0f40,#5a2390)] p-5 text-white shadow-lg transition hover:-translate-y-0.5"
      : "block rounded-2xl border bg-card p-4 transition hover:bg-secondary/60"}>
      {live && <span className="mb-3 inline-flex items-center gap-1.5 rounded-full bg-red-500 px-2.5 py-0.5 text-xs font-semibold"><span className="size-1.5 animate-pulse rounded-full bg-white" /> LIVE</span>}
      <p className={live ? "text-xl font-semibold" : "font-semibold"}>{r.title}</p>
      {r.description && <p className={live ? "mt-1 line-clamp-2 text-sm text-white/75" : "mt-0.5 line-clamp-2 text-sm text-muted-foreground"}>{r.description}</p>}
      <p className={live ? "mt-3 flex items-center gap-1.5 text-sm text-white/80" : "mt-2 flex items-center gap-1.5 text-xs text-muted-foreground"}>
        <Mic className="size-3.5" /> {r.hostName}{r.tribeName ? ` · ${r.tribeName} tribe` : ""}{!live && r.status === "scheduled" ? ` · ${when(r.startsAt)}` : ""}
      </p>
    </Link>
  );
}

export default function RoomsPage() {
  const data = useQuery(api.rooms.rooms.list, {});
  return (
    <div className="mx-auto max-w-4xl space-y-8 px-4 py-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="flex items-center gap-2 text-4xl font-semibold"><Radio className="size-8 text-primary" /> Purpose Rooms</h1>
          <p className="mt-1 text-muted-foreground">Live audio conversations. Drop in, listen, and raise your hand to speak.</p>
        </div>
        {data?.canHost && <NewRoom tribes={data.hostTribes} isStaff={data.isStaff} />}
      </header>
      {data === undefined ? <p className="text-muted-foreground">Loading…</p> : data === null ? null : (
        <>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Live now</h2>
            {data.live.length === 0
              ? <p className="rounded-2xl border border-dashed p-6 text-center text-sm text-muted-foreground">No rooms are live right now. Check what's coming up below.</p>
              : <div className="grid gap-4 sm:grid-cols-2">{data.live.map((r) => <Card key={r._id} r={r} live />)}</div>}
          </section>
          <section className="space-y-3">
            <h2 className="flex items-center gap-2 text-lg font-semibold"><CalendarClock className="size-5" /> Coming up</h2>
            {data.upcoming.length === 0 ? <p className="text-sm text-muted-foreground">Nothing scheduled yet.</p>
              : <div className="grid gap-3 sm:grid-cols-2">{data.upcoming.map((r) => <Card key={r._id} r={r} />)}</div>}
          </section>
          {data.recent.length > 0 && (
            <section className="space-y-3">
              <h2 className="flex items-center gap-2 text-lg font-semibold"><Users className="size-5" /> Recently ended</h2>
              <div className="grid gap-3 sm:grid-cols-2">{data.recent.map((r) => <Card key={r._id} r={r} />)}</div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
