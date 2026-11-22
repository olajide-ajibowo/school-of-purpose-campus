import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, Check, Church } from "lucide-react";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";

type Kind = "devotional" | "prayer" | "teaching";

function errorMessage(e: unknown): string {
  return e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong";
}

function NewDevotion() {
  const create = useMutation(api.campus.chapel.create);
  const [title, setTitle] = useState("");
  const [scripture, setScripture] = useState("");
  const [body, setBody] = useState("");
  const [kind, setKind] = useState<Kind>("devotional");
  const submit = async () => {
    if (!title.trim() || !scripture.trim() || !body.trim()) return toast.error("Fill in every field");
    try {
      await create({ title: title.trim(), scripture: scripture.trim(), body: body.trim(), kind });
      setTitle(""); setScripture(""); setBody("");
      toast.success("Devotion posted");
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <div className="space-y-2 rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-5">
      <h2 className="font-semibold">Post to the Chapel</h2>
      <Select value={kind} onValueChange={(k) => setKind(k as Kind)}>
        <SelectTrigger aria-label="Post type"><SelectValue /></SelectTrigger>
        <SelectContent>
          <SelectItem value="devotional">Devotional</SelectItem>
          <SelectItem value="prayer">Prayer points</SelectItem>
          <SelectItem value="teaching">Teaching</SelectItem>
        </SelectContent>
      </Select>
      <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
      <Input placeholder="Scripture, e.g. Psalm 23:1-3" value={scripture} onChange={(e) => setScripture(e.target.value)} />
      <Textarea placeholder="Devotion message" value={body} onChange={(e) => setBody(e.target.value)} />
      <Button onClick={submit}>Post</Button>
    </div>
  );
}

function ReflectionNote({ devotionId, initial }: { devotionId: Id<"devotions">; initial: string }) {
  const save = useMutation(api.campus.devotion.saveNote);
  const [note, setNote] = useState(initial);
  return (
    <div className="space-y-2 border-t border-foreground/10 pt-3">
      <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="My private reflection" maxLength={3000} />
      <Button size="sm" variant="secondary" onClick={async () => { try { await save({ devotionId, note }); toast.success("Note saved"); } catch (e) { toast.error(errorMessage(e)); } }}>Save note</Button>
    </div>
  );
}

export default function ChapelPage() {
  const notes = useQuery(api.campus.devotion.myNotes, {});
  const [tab, setTab] = useState<Kind>("devotional");
  const devotions = useQuery(api.campus.chapel.list, {});
  const markRead = useMutation(api.campus.chapel.markRead);
  const { isAdmin } = useViewer();
  const shown = devotions?.filter((d) => (d.kind ?? "devotional") === tab) ?? [];
  return (
    <div className="space-y-6">
      <div>
        <Link to="/campus" className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
          <ArrowLeft className="size-4" /> Campus
        </Link>
        <h1 className="text-3xl font-semibold">Chapel</h1>
        <p className="text-muted-foreground">Evening devotion to close your day.</p>
      </div>
      {isAdmin && <NewDevotion />}
      <Tabs value={tab} onValueChange={(t) => setTab(t as Kind)}>
        <TabsList>
          <TabsTrigger value="devotional">Devotionals</TabsTrigger>
          <TabsTrigger value="prayer">Prayer points</TabsTrigger>
          <TabsTrigger value="teaching">Teachings</TabsTrigger>
        </TabsList>
      </Tabs>
      {devotions === undefined ? (
        <Skeleton className="h-40 w-full" />
      ) : shown.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><Church /></EmptyMedia>
            <EmptyTitle>No devotions yet</EmptyTitle>
            <EmptyDescription>Check back this evening.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-4">
          {shown.map((d) => (
            <article key={d._id} className="space-y-2 rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-5">
              <p className="text-xs text-muted-foreground">{new Date(d.publishedAt).toLocaleDateString([], { dateStyle: "full" })}</p>
              <h2 className="text-xl font-semibold">{d.title}</h2>
              <p className="text-sm font-medium italic text-primary">{d.scripture}</p>
              <p className="whitespace-pre-wrap text-sm">{d.body}</p>
              <Button
                size="sm"
                variant={d.isRead ? "secondary" : "default"}
                disabled={d.isRead}
                onClick={() => markRead({ devotionId: d._id })}
              >
                <Check className="size-4" /> {d.isRead ? "Read" : "Mark as read"}
              </Button>
              {notes !== undefined && <ReflectionNote key={`${d._id}-${notes[d._id] ?? ""}`} devotionId={d._id} initial={notes[d._id] ?? ""} />}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
