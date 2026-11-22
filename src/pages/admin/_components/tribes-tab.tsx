import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Archive, ArchiveRestore, Crown, Pencil, Plus } from "lucide-react";
import { Switch } from "@/components/ui/switch.tsx";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { api } from "@/convex/_generated/api.js";
import { SPHERES } from "@/convex/lib/tribes.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog.tsx";
import { useAction } from "@/hooks/use-action.ts";

const CARD = "rounded-2xl border border-foreground/10 bg-card/60 p-4 shadow-sm";

function TribeDialog({ tribe }: { tribe?: Doc<"tribes"> }) {
  const save = useMutation(api.square.tribes.save);
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(tribe?.name ?? "");
  const [sphere, setSphere] = useState(tribe?.sphere ?? SPHERES[0]);
  const [description, setDescription] = useState(tribe?.description ?? "");
  const [keywords, setKeywords] = useState((tribe?.keywords ?? []).join(", "));
  const { run, pending } = useAction(
    () => save({ tribeId: tribe?._id, name, sphere, description, keywords: keywords.split(",") }),
    tribe ? "Tribe updated" : "Tribe created",
  );
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {tribe ? <Button size="sm" variant="ghost"><Pencil className="size-4" /> Edit</Button> : <Button><Plus className="size-4" /> New tribe</Button>}
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>{tribe ? "Edit tribe" : "New tribe"}</DialogTitle></DialogHeader>
        <form className="space-y-3" onSubmit={async (e) => { e.preventDefault(); if (await run()) setOpen(false); }}>
          <div className="space-y-1"><Label htmlFor="t-name">Name</Label><Input id="t-name" value={name} onChange={(e) => setName(e.target.value)} required /></div>
          <div className="space-y-1">
            <Label htmlFor="t-sphere">Area of purpose</Label>
            <Input id="t-sphere" list="spheres" value={sphere} onChange={(e) => setSphere(e.target.value)} />
            <datalist id="spheres">{SPHERES.map((s) => <option key={s} value={s} />)}</datalist>
          </div>
          <div className="space-y-1"><Label htmlFor="t-desc">Description</Label><Textarea id="t-desc" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
          <div className="space-y-1">
            <Label htmlFor="t-keys">Matching words</Label>
            <Textarea id="t-keys" value={keywords} onChange={(e) => setKeywords(e.target.value)} placeholder="teach, mentor, school" />
            <p className="text-xs text-muted-foreground">Separate with commas. When a student allows matching, these words are looked for in their purpose, calling and assignments.</p>
          </div>
          <Button type="submit" disabled={pending || !name.trim()}>Save</Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function EldersDialog({ tribe }: { tribe: Doc<"tribes"> }) {
  const [open, setOpen] = useState(false);
  const members = useQuery(api.square.tribes.adminMembers, open ? { tribeId: tribe._id } : "skip");
  const setElder = useMutation(api.square.tribes.setElder);
  const [search, setSearch] = useState("");
  const shown = (members ?? []).filter((m) => m.name.toLowerCase().includes(search.trim().toLowerCase()));
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild><Button size="sm" variant="ghost"><Crown className="size-4" /> Elders</Button></DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Elders of {tribe.name}</DialogTitle></DialogHeader>
        <p className="text-sm text-muted-foreground">Elders can set the weekly challenge, pin posts, and show with a gold ring. Choose from the tribe's members.</p>
        <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find a member" aria-label="Find a member" />
        <div className="max-h-80 space-y-1 overflow-y-auto">
          {members === undefined ? <Skeleton className="h-10" /> : shown.length === 0 ? <p className="text-sm text-muted-foreground">No members yet.</p> : shown.map((m) => (
            <label key={m.userId} className="flex cursor-pointer items-center justify-between gap-2 rounded-lg p-2 hover:bg-muted">
              <span className="text-sm">{m.name} {m.circle && <span className="text-xs text-muted-foreground">(circle {m.circle})</span>}</span>
              <Switch checked={m.elder} onCheckedChange={(on) => void setElder({ tribeId: tribe._id, userId: m.userId, elder: on })} aria-label={`${m.name} is an elder`} />
            </label>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export default function TribesTab() {
  const tribes = useQuery(api.square.tribes.adminList, {});
  const setArchived = useMutation(api.square.tribes.setArchived);
  const addStarter = useMutation(api.square.tribes.addStarterTribes);
  const starter = useAction(() => addStarter({}), "Starter tribes added");
  if (tribes === undefined) return <Skeleton className="h-48 rounded-2xl" />;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <TribeDialog />
        {tribes.length === 0 && <Button variant="secondary" disabled={starter.pending} onClick={() => void starter.run()}>Add the 10 starter tribes</Button>}
      </div>
      {tribes.length === 0 && <p className="text-sm text-muted-foreground">No tribes yet. Add the starter set, then edit them to suit the school.</p>}
      <div className="grid gap-3 md:grid-cols-2">
        {tribes.map((t) => (
          <div key={t._id} className={CARD}>
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="font-semibold">{t.name} {t.archived && <Badge variant="destructive">Hidden</Badge>}</p>
                <p className="text-xs text-muted-foreground">{t.sphere} · {t.memberCount} {t.memberCount === 1 ? "member" : "members"}</p>
              </div>
              <div className="flex shrink-0">
                <EldersDialog tribe={t} />
                <TribeDialog tribe={t} />
                <Button size="sm" variant="ghost" aria-label={t.archived ? "Show tribe" : "Hide tribe"} onClick={() => void setArchived({ tribeId: t._id, archived: !t.archived })}>
                  {t.archived ? <ArchiveRestore className="size-4" /> : <Archive className="size-4" />}
                </Button>
              </div>
            </div>
            <p className="mt-1 text-sm text-muted-foreground">{t.description}</p>
            <p className="mt-2 line-clamp-2 text-xs text-muted-foreground">Matching words: {t.keywords.join(", ") || "none"}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
