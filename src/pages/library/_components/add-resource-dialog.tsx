import { useState } from "react";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { Pencil, Plus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { ACCESS, KINDS, type Access, type Kind } from "../_lib/kinds.ts";
import type { Resource } from "./resource-card.tsx";

type Props = { resource?: Resource };

export default function ResourceDialog({ resource }: Props) {
  const getUrl = useMutation(api.library.resources.generateUploadUrl);
  const create = useMutation(api.library.resources.create);
  const update = useMutation(api.library.resources.update);
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [title, setTitle] = useState(resource?.title ?? "");
  const [description, setDescription] = useState(resource?.description ?? "");
  const [category, setCategory] = useState(resource?.category ?? "");
  const [author, setAuthor] = useState(resource?.author ?? "");
  const [kind, setKind] = useState<Kind>(resource?.kind ?? "ebook");
  const [access, setAccess] = useState<Access>(resource?.access ?? "members");
  const [link, setLink] = useState(resource?.url ?? "");
  const [published, setPublished] = useState(resource?.published ?? true);
  const [file, setFile] = useState<File | null>(null);
  const [cover, setCover] = useState<File | null>(null);

  const upload = async (f: File): Promise<Id<"_storage">> => {
    const target = await getUrl({});
    const res = await fetch(target, { method: "POST", headers: { "Content-Type": f.type || "application/octet-stream" }, body: f });
    if (!res.ok) throw new Error("Upload failed");
    return ((await res.json()) as { storageId: Id<"_storage"> }).storageId;
  };

  const submit = async () => {
    setBusy(true);
    try {
      const storageId = file ? await upload(file) : undefined;
      const coverStorageId = cover ? await upload(cover) : undefined;
      const body = { title, description, category, author, kind, access, storageId, coverStorageId, url: link || undefined, published };
      if (resource) await update({ resourceId: resource._id, ...body });
      else await create(body);
      toast.success(resource ? "Resource updated" : "Resource added");
      setOpen(false);
      if (!resource) { setTitle(""); setDescription(""); setCategory(""); setAuthor(""); setLink(""); }
      setFile(null); setCover(null);
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Upload or save failed. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        {resource ? (
          <Button variant="ghost" size="icon" aria-label="Edit"><Pencil className="size-4" /></Button>
        ) : (
          <Button><Plus className="size-4" /> Add resource</Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>{resource ? "Edit resource" : "Add a resource"}</DialogTitle></DialogHeader>
        <div className="space-y-3">
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
          <Input value={author} onChange={(e) => setAuthor(e.target.value)} placeholder="Author" />
          <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Short description" />
          <div className="grid grid-cols-2 gap-2">
            <Select value={kind} onValueChange={(k) => setKind(k as Kind)}>
              <SelectTrigger aria-label="Resource type"><SelectValue /></SelectTrigger>
              <SelectContent>{KINDS.map((k) => <SelectItem key={k.value} value={k.value}>{k.label}</SelectItem>)}</SelectContent>
            </Select>
            <Input value={category} onChange={(e) => setCategory(e.target.value)} placeholder="Category" />
          </div>
          <div className="space-y-1">
            <Label>Who can open it</Label>
            <Select value={access} onValueChange={(a) => setAccess(a as Access)}>
              <SelectTrigger aria-label="Who can open it"><SelectValue /></SelectTrigger>
              <SelectContent>{ACCESS.map((a) => <SelectItem key={a.value} value={a.value}>{a.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1">
            <Label>{resource ? "Replace the file (optional)" : "Upload a file"}</Label>
            <Input type="file" onChange={(e) => setFile(e.target.files?.[0] ?? null)} />
          </div>
          <Input value={link} onChange={(e) => setLink(e.target.value)} placeholder="Or paste a link (https://...)" />
          <div className="space-y-1">
            <Label>Cover image (optional)</Label>
            <Input type="file" accept="image/*" onChange={(e) => setCover(e.target.files?.[0] ?? null)} />
          </div>
          <div className="flex items-center gap-2">
            <Switch checked={published} onCheckedChange={setPublished} id="pub" />
            <Label htmlFor="pub">Published</Label>
          </div>
          <Button onClick={submit} disabled={busy || !title.trim()}>{busy ? "Saving..." : "Save resource"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
