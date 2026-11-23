import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { Archive, ArchiveRestore, BookOpen, Check, CircleDashed, GraduationCap, Pencil, Plus, Tag, UsersRound } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { FunctionReturnType } from "convex/server";
import { formatMoney } from "@/convex/lib/pricing.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";

type Row = FunctionReturnType<typeof api.academics.programmes.list>[number];

function priceLabel(p: Row): string {
  if (p.accessType === "free") return "Free";
  if (p.accessType === "pass") return "Campus Pass";
  if (p.accessType === "payWhatYouCan") return "Pay what you can";
  return formatMoney(p.priceNgn, "NGN") + (p.priceUsd ? ` / ${formatMoney(p.priceUsd, "USD")}` : "");
}

function NewProgrammeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const create = useMutation(api.academics.programmes.create);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [paid, setPaid] = useState(true);
  const [price, setPrice] = useState("");
  const [weeks, setWeeks] = useState("8");
  const action = useAction(
    () => create({ title, description, paid, priceNaira: paid ? Number(price.replace(/[,\s₦]/g, "")) : undefined, durationWeeks: Number(weeks) }),
    "Programme created. It is hidden until you make it visible.",
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>New programme</DialogTitle>
          <DialogDescription>It starts hidden from students. Add its courses and an intake, then make it visible.</DialogDescription>
        </DialogHeader>
        <form
          id="new-programme"
          className="space-y-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await action.run()) {
              setTitle(""); setDescription(""); setPrice(""); setWeeks("8");
              onOpenChange(false);
            }
          }}
        >
          <div className="space-y-1.5">
            <Label htmlFor="np-title">Name</Label>
            <Input id="np-title" required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="For example: Purpose for Business Leaders" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="np-desc">Description</Label>
            <Textarea id="np-desc" required rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Who it is for and what they will gain. Students read this on the Admissions page." />
          </div>
          <fieldset className="space-y-2">
            <legend className="text-sm font-medium">Fee</legend>
            <div className="grid grid-cols-2 gap-2">
              {[{ v: false, label: "Free", hint: "Like the School of Purpose Programme" }, { v: true, label: "Paid", hint: "A specialised programme with a fee" }].map((o) => (
                <button
                  key={o.label}
                  type="button"
                  onClick={() => setPaid(o.v)}
                  aria-pressed={paid === o.v}
                  className={cn("cursor-pointer rounded-xl border p-3 text-left transition-colors", paid === o.v ? "border-primary bg-primary/10" : "hover:bg-muted")}
                >
                  <span className="block font-medium">{o.label}</span>
                  <span className="block text-xs text-muted-foreground">{o.hint}</span>
                </button>
              ))}
            </div>
          </fieldset>
          <div className="grid gap-3 sm:grid-cols-2">
            {paid && (
              <div className="space-y-1.5">
                <Label htmlFor="np-price">Fee in naira</Label>
                <Input id="np-price" required inputMode="numeric" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="50,000" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="np-weeks">Length in weeks</Label>
              <Input id="np-weeks" required type="number" min={1} max={104} value={weeks} onChange={(e) => setWeeks(e.target.value)} />
            </div>
          </div>
          {paid && <p className="text-xs text-muted-foreground">You can add a dollar price, instalments, an early-bird price or coupons afterwards in Pricing.</p>}
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="new-programme" disabled={action.pending}><Plus className="size-4" /> Create programme</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function EditDialog({ row, open, onOpenChange }: { row: Row; open: boolean; onOpenChange: (o: boolean) => void }) {
  const update = useMutation(api.academics.programmes.update);
  const [title, setTitle] = useState(row.title);
  const [description, setDescription] = useState(row.description);
  const action = useAction(() => update({ programmeId: row._id, title, description }), "Programme saved");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader><DialogTitle>Edit {row.title}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <div className="space-y-1.5"><Label htmlFor={`t-${row._id}`}>Name</Label><Input id={`t-${row._id}`} value={title} onChange={(e) => setTitle(e.target.value)} /></div>
          <div className="space-y-1.5"><Label htmlFor={`d-${row._id}`}>Description</Label><Textarea id={`d-${row._id}`} rows={4} value={description} onChange={(e) => setDescription(e.target.value)} /></div>
        </div>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={action.pending} onClick={async () => { if (await action.run()) onOpenChange(false); }}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function Step({ done, children }: { done: boolean; children: React.ReactNode }) {
  return (
    <li className={cn("flex items-center gap-2 text-sm", done ? "text-foreground" : "text-muted-foreground")}>
      {done ? <Check className="size-4 text-accent" aria-hidden="true" /> : <CircleDashed className="size-4" aria-hidden="true" />}
      <span>{children}</span>
    </li>
  );
}

function ProgrammeCard({ row }: { row: Row }) {
  const setPublished = useMutation(api.academics.catalog.setProgrammePublished);
  const setArchived = useMutation(api.academics.programmes.setArchived);
  const [editing, setEditing] = useState(false);
  const free = row.accessType === "free";
  const ready = row.courses > 0 && row.openCohorts > 0;
  return (
    <article className={cn("space-y-4 rounded-2xl border bg-card p-5", row.archived && "opacity-70")}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-serif text-xl font-semibold">{row.title}</h3>
            <Badge variant={free ? "secondary" : "default"} className={cn(!free && "bg-chart-3 text-white")}><Tag className="size-3" /> {priceLabel(row)}</Badge>
            {row.archived ? <Badge variant="outline">Archived</Badge> : row.isPublished ? <Badge variant="outline" className="border-accent text-foreground">Visible to students</Badge> : <Badge variant="outline">Hidden (draft)</Badge>}
          </div>
          <p className="line-clamp-2 max-w-prose text-sm text-muted-foreground">{row.description}</p>
        </div>
        <Button size="sm" variant="ghost" onClick={() => setEditing(true)}><Pencil className="size-4" /> Edit</Button>
      </div>

      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div><dt className="text-muted-foreground">Courses</dt><dd className="font-semibold">{row.courses}</dd></div>
        <div><dt className="text-muted-foreground">Intakes</dt><dd className="font-semibold">{row.cohorts}{row.openCohorts ? ` (${row.openCohorts} open)` : ""}</dd></div>
        <div><dt className="text-muted-foreground">Students</dt><dd className="font-semibold">{row.students}</dd></div>
        <div><dt className="text-muted-foreground">Length</dt><dd className="font-semibold">{row.durationWeeks} weeks</dd></div>
      </dl>

      {!row.archived && !row.isPublished && (
        <div className="rounded-xl bg-secondary/60 p-4">
          <p className="text-sm font-medium">Before students can apply</p>
          <ol className="mt-2 space-y-1">
            <Step done={row.courses > 0}>Add its courses and lessons in Curriculum</Step>
            <Step done={true}>Set the fee ({priceLabel(row)}). Change it any time in Pricing</Step>
            <Step done={row.openCohorts > 0}>Open an intake in Cohorts, with start date and seats</Step>
            <Step done={false}>Switch on "Visible to students" below</Step>
          </ol>
        </div>
      )}

      {!row.archived && (
        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <Button asChild size="sm" variant="secondary"><Link to={`/admin?tab=curriculum&programme=${row._id}`}><BookOpen className="size-4" /> Courses</Link></Button>
          <Button asChild size="sm" variant="secondary"><Link to="/admin?tab=pricing"><Tag className="size-4" /> Price and payment</Link></Button>
          <Button asChild size="sm" variant="secondary"><Link to="/admin?tab=cohorts"><UsersRound className="size-4" /> Intakes</Link></Button>
          <label className="ml-auto flex cursor-pointer items-center gap-2 text-sm">
            <Switch
              checked={row.isPublished}
              onCheckedChange={(v) => void setPublished({ programmeId: row._id, isPublished: v })}
              aria-label={`Show ${row.title} to students`}
            />
            Visible to students{!row.isPublished && !ready ? " (finish the steps first)" : ""}
          </label>
        </div>
      )}
      <div className="flex justify-end">
        <Button
          size="sm"
          variant="ghost"
          className="text-muted-foreground"
          onClick={() => {
            if (row.archived || window.confirm(`Archive ${row.title}? It disappears from the website and its open intakes close. Students already in it keep their place.`)) {
              void setArchived({ programmeId: row._id, archived: !row.archived });
            }
          }}
        >
          {row.archived ? <><ArchiveRestore className="size-4" /> Restore</> : <><Archive className="size-4" /> Archive</>}
        </Button>
      </div>
      <EditDialog row={row} open={editing} onOpenChange={setEditing} />
    </article>
  );
}

export default function ProgrammesTab() {
  const rows = useQuery(api.academics.programmes.list, {});
  const [creating, setCreating] = useState(false);
  const [showArchived, setShowArchived] = useState(false);
  if (rows === undefined) return <div className="space-y-3">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-2xl" />)}</div>;
  const live = rows.filter((r) => !r.archived);
  const archived = rows.filter((r) => r.archived);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="max-w-prose">
          <h2 className="text-xl font-semibold">Programmes</h2>
          <p className="text-sm text-muted-foreground">
            Every programme the school offers. The School of Purpose Programme is free; specialised programmes can carry a fee.
            Until online payment is switched on, students on a paid programme are asked to pay by bank transfer, and you unlock them in Pricing, Grant access.
          </p>
        </div>
        <Button onClick={() => setCreating(true)}><Plus className="size-4" /> New programme</Button>
      </div>
      {live.length === 0 ? (
        <div className="rounded-2xl border border-dashed p-8 text-center">
          <GraduationCap className="mx-auto size-8 text-primary" aria-hidden="true" />
          <p className="mt-2 font-medium">No programmes yet</p>
        </div>
      ) : (
        <div className="space-y-4">{live.map((r) => <ProgrammeCard key={r._id} row={r} />)}</div>
      )}
      {archived.length > 0 && (
        <div className="space-y-3">
          <button type="button" className="cursor-pointer text-sm text-muted-foreground underline" onClick={() => setShowArchived((v) => !v)}>
            {showArchived ? "Hide" : "Show"} archived programmes ({archived.length})
          </button>
          {showArchived && archived.map((r) => <ProgrammeCard key={r._id} row={r} />)}
        </div>
      )}
      <NewProgrammeDialog open={creating} onOpenChange={setCreating} />
    </div>
  );
}
