import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { BookMarked, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { partsOf } from "./knowledge/extract-pdf.ts";

type Kind = "book" | "lecture" | "bible" | "other";
const msg = (e: unknown) => (e instanceof ConvexError ? (e.data as { message: string }).message : e instanceof Error ? e.message : "Something went wrong");

function AddMaterial({ isAdmin }: { isAdmin: boolean }) {
  const create = useMutation(api.bowo.knowledge.createSource);
  const addText = useMutation(api.bowo.knowledge.addText);
  const finish = useMutation(api.bowo.knowledge.finish);
  const remove = useMutation(api.bowo.knowledge.removeBatch);
  const [title, setTitle] = useState("");
  const [author, setAuthor] = useState("");
  const [kind, setKind] = useState<Kind>("book");
  const [pasted, setPasted] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState(false);

  if (!isAdmin) return null;

  const submit = async () => {
    setBusy(true);
    let sourceId: Id<"knowledgeSources"> | null = null;
    try {
      setStatus("Reading the text...");
      // The PDF reader is large, so it is only fetched when a PDF is actually uploaded.
      const text = file ? await (await import("./knowledge/read-pdf.ts")).extractPdfText(file, (p, t) => setStatus(`Reading page ${p} of ${t}...`)) : pasted;
      if (text.replace(/\s/g, "").length < 200) {
        throw new Error("Very little text was found. Scanned PDFs have no readable text; paste the text instead.");
      }
      sourceId = await create({ title, author, kind });
      const parts = partsOf(text);
      let order = 0;
      for (let i = 0; i < parts.length; i++) {
        setStatus(`Indexing part ${i + 1} of ${parts.length}...`);
        order += await addText({ sourceId, text: parts[i] ?? "", order });
      }
      await finish({ sourceId });
      toast.success(`Indexed ${order} excerpts`);
      setTitle(""); setAuthor(""); setPasted(""); setFile(null);
    } catch (e) {
      toast.error(msg(e));
      if (sourceId) while (!(await remove({ sourceId }))) { /* clear the half-finished upload */ }
    } finally {
      setBusy(false);
      setStatus("");
    }
  };

  return (
    <div className="space-y-3 rounded-2xl border bg-card p-4">
      <p className="font-semibold">Add approved material</p>
      <p className="text-sm text-muted-foreground">Only add text you have the right to use and that you approve BOWO AI drawing on. Headings such as "Chapter 3" or "Lesson 2" are used as citation labels.</p>
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="space-y-1 sm:col-span-2"><Label htmlFor="kt">Title</Label><Input id="kt" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Formed in Brokenness" /></div>
        <div className="space-y-1">
          <Label>Type</Label>
          <Select value={kind} onValueChange={(x) => setKind(x as Kind)}>
            <SelectTrigger aria-label="Type"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="book">Book</SelectItem>
              <SelectItem value="lecture">Lecture or course material</SelectItem>
              <SelectItem value="bible">Bible reference</SelectItem>
              <SelectItem value="other">Other</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1 sm:col-span-3"><Label htmlFor="ka">Author (optional)</Label><Input id="ka" value={author} onChange={(e) => setAuthor(e.target.value)} /></div>
      </div>
      <div className="space-y-1"><Label htmlFor="kf">Upload a PDF</Label><Input id="kf" type="file" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0] ?? null)} /></div>
      <div className="space-y-1">
        <Label htmlFor="kp">Or paste the text</Label>
        <Textarea id="kp" rows={5} value={pasted} disabled={!!file} onChange={(e) => setPasted(e.target.value)} />
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button disabled={busy || !title.trim() || (!file && !pasted.trim())} onClick={submit}>{busy ? "Working..." : "Index this material"}</Button>
        {status && <span className="text-sm text-muted-foreground">{status}</span>}
      </div>
    </div>
  );
}

export default function KnowledgeTab({ isAdmin }: { isAdmin: boolean }) {
  const rows = useQuery(api.bowo.knowledge.list, {});
  const remove = useMutation(api.bowo.knowledge.removeBatch);
  const [removing, setRemoving] = useState<string | null>(null);

  const del = async (id: Id<"knowledgeSources">) => {
    if (!window.confirm("Remove this material from BOWO AI? Its indexed excerpts will be deleted.")) return;
    setRemoving(id);
    try {
      while (!(await remove({ sourceId: id }))) { /* keeps going one batch at a time */ }
      toast.success("Removed");
    } catch (e) {
      toast.error(msg(e));
    } finally {
      setRemoving(null);
    }
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">BOWO AI only draws on what is listed here. If a book is not indexed, it tells students so instead of guessing.</p>
      <AddMaterial isAdmin={isAdmin} />
      {rows === undefined ? <Skeleton className="h-20" /> : rows.length === 0 ? (
        <p className="rounded-2xl border bg-muted/50 p-4 text-sm">Nothing indexed yet. BOWO AI currently has no School of Purpose book text.</p>
      ) : (
        <ul className="space-y-2">
          {rows.map((s) => (
            <li key={s._id} className="flex items-center gap-3 rounded-2xl border bg-card p-3">
              <BookMarked className="size-5 shrink-0 text-primary" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{s.title}</p>
                <p className="text-xs text-muted-foreground">{s.kind}{s.author ? ` by ${s.author}` : ""} - {s.chunkCount} excerpts</p>
              </div>
              <Badge variant={s.status === "indexed" ? "default" : "secondary"}>{s.status === "indexed" ? "Indexed" : "Not ready"}</Badge>
              {isAdmin && <Button size="icon" variant="ghost" disabled={removing === s._id} aria-label="Remove" onClick={() => del(s._id)}><Trash2 className="size-4" /></Button>}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
