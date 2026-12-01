import { useState } from "react";
import { useQuery, useMutation } from "convex/react";
import { BookMarked, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch.tsx";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { uploadFile } from "@/lib/upload-file.ts";
import { errorMessage } from "@/hooks/use-action.ts";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { useFields } from "../_lib/use-fields.ts";

type Contact = { email: string; phone: string; whatsapp: string; address: string; rcNumber: string };

const FIELDS: { key: keyof Contact; label: string; placeholder: string; type?: string }[] = [
  { key: "email", label: "School email", placeholder: "hello@schoolofpurposeglobal.com", type: "email" },
  { key: "whatsapp", label: "WhatsApp number", placeholder: "+234 801 234 5678" },
  { key: "phone", label: "Phone number", placeholder: "+234 801 234 5678" },
  { key: "rcNumber", label: "RC number", placeholder: "1234567" },
];

function Form({ initial }: { initial: Contact }) {
  const save = useMutation(api.settings.saveContact);
  const f = useFields(initial);
  const { run, pending } = useAction(() => save(f.values), "School details saved");
  return (
    <form
      className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        void run();
      }}
    >
      <div>
        <h3 className="text-lg font-semibold">Contact details</h3>
        <p className="text-sm text-muted-foreground">Shown on the Contact page and at the bottom of every public page. Leave a box empty to hide it.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map((x) => (
          <div key={x.key} className="space-y-1.5">
            <Label htmlFor={`school-${x.key}`}>{x.label}</Label>
            <Input id={`school-${x.key}`} type={x.type ?? "text"} placeholder={x.placeholder} value={f.values[x.key]} onChange={f.set(x.key)} />
          </div>
        ))}
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="school-address">Address</Label>
          <Textarea id="school-address" rows={2} placeholder="12 Purpose Avenue, Lekki, Lagos, Nigeria" value={f.values.address} onChange={f.set("address")} />
        </div>
      </div>
      <Button type="submit" disabled={pending}>Save details</Button>
    </form>
  );
}

function HandbookSettings() {
  const h = useQuery(api.handbook.mine, {});
  const getUrl = useMutation(api.handbook.generateUploadUrl);
  const save = useMutation(api.handbook.save);
  const remove = useMutation(api.handbook.remove);
  const [tell, setTell] = useState(true);
  const [busy, setBusy] = useState(false);

  const upload = async (file: File) => {
    if (file.type && file.type !== "application/pdf") { toast.error("Please choose a PDF file."); return; }
    setBusy(true);
    try {
      const storageId = await uploadFile(() => getUrl(), file);
      await save({ storageId, fileName: file.name, tellStudents: tell });
      toast.success(tell ? "Handbook uploaded, and admitted students have been told" : "Handbook uploaded");
    } catch (e) {
      toast.error(e instanceof Error && !("data" in e) ? e.message : errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <BookMarked className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <h3 className="text-lg font-semibold">Student handbook</h3>
          <p className="text-sm text-muted-foreground">A PDF that students can read and download once they have final admission. It appears on their Admissions page and in the Library.</p>
        </div>
      </div>
      {h === undefined ? <Skeleton className="h-10 w-full" /> : h?.status === "ready" ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-muted/60 p-3 text-sm">
          <FileLink url={h.url} name="Student handbook" fileName={h.fileName} kind="pdf" className="min-w-0 flex-1 truncate font-medium underline-offset-4 hover:underline">{h.fileName}</FileLink>
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void remove({}).then(() => toast.success("Handbook removed"), (e) => toast.error(errorMessage(e)))}><Trash2 className="size-4" /> Remove</Button>
        </div>
      ) : <p className="text-sm text-muted-foreground">No handbook uploaded yet.</p>}
      <label className="flex items-center justify-between gap-3 text-sm">
        <span>Tell students who already have final admission</span>
        <Switch checked={tell} onCheckedChange={setTell} aria-label="Tell admitted students" />
      </label>
      <Button asChild disabled={busy}>
        <label className="cursor-pointer">
          <Upload className="size-4" /> {busy ? "Uploading…" : h?.status === "ready" ? "Replace with a new PDF" : "Upload the handbook (PDF)"}
          <input type="file" accept="application/pdf" hidden disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f); }} />
        </label>
      </Button>
    </section>
  );
}


function CertificateArtwork() {
  const art = useQuery(api.certificates.artwork, {});
  const getUrl = useMutation(api.certificates.artworkUploadUrl);
  const save = useMutation(api.certificates.saveArtwork);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState<string | null>(null);
  const [title, setTitle] = useState<string | null>(null);

  const upload = async (file: File, which: "signatureStorageId" | "stampStorageId") => {
    if (!file.type.startsWith("image/")) { toast.error("Please choose a picture (PNG is best)."); return; }
    setBusy(true);
    try {
      const storageId = await uploadFile(() => getUrl(), file);
      await save({ [which]: storageId });
      toast.success(which === "signatureStorageId" ? "Signature saved" : "Stamp saved");
    } catch (e) {
      toast.error(e instanceof Error && !("data" in e) ? e.message : errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const slot = (label: string, url: string | null | undefined, which: "signatureStorageId" | "stampStorageId") => (
    <div className="space-y-2 rounded-xl border p-3">
      <p className="text-sm font-medium">{label}</p>
      <div className="flex h-24 items-center justify-center rounded-lg bg-[#fbf6ea]">{url ? <img src={url} alt={label} className="max-h-20 max-w-full" /> : <span className="text-xs text-muted-foreground">Not uploaded</span>}</div>
      <div className="flex gap-2">
        <Button asChild size="sm" variant="secondary" disabled={busy}>
          <label className="cursor-pointer"><Upload className="size-4" /> {url ? "Replace" : "Upload"}<input type="file" accept="image/png,image/jpeg,image/webp" hidden disabled={busy} onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void upload(f, which); }} /></label>
        </Button>
        {url && <Button size="sm" variant="ghost" disabled={busy} onClick={() => void save({ [which]: null }).then(() => toast.success("Removed"), (e) => toast.error(errorMessage(e)))}><Trash2 className="size-4" /> Remove</Button>}
      </div>
    </div>
  );

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex items-start gap-3">
        <BookMarked className="mt-1 size-5 shrink-0 text-primary" aria-hidden="true" />
        <div>
          <h3 className="text-lg font-semibold">Certificates: signature and stamp</h3>
          <p className="text-sm text-muted-foreground">Printed on every certificate. Use a clear photo or scan on a plain white or see-through background; PNG works best. <a href="/certificate/sample" target="_blank" rel="noreferrer" className="text-primary underline">See a sample certificate</a>.</p>
        </div>
      </div>
      {art === undefined ? <Skeleton className="h-32 w-full" /> : (
        <>
          <div className="grid gap-3 sm:grid-cols-2">
            {slot("Signature", art.signatureUrl, "signatureStorageId")}
            {slot("Company stamp", art.stampUrl, "stampStorageId")}
          </div>
          <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
            <div className="space-y-1.5"><Label htmlFor="sig-name">Name under the signature</Label><Input id="sig-name" value={name ?? art.signatoryName} onChange={(e) => setName(e.target.value)} /></div>
            <div className="space-y-1.5"><Label htmlFor="sig-title">Title</Label><Input id="sig-title" value={title ?? art.signatoryTitle} onChange={(e) => setTitle(e.target.value)} /></div>
            <Button disabled={busy || (name === null && title === null)} onClick={() => void save({ signatoryName: name ?? undefined, signatoryTitle: title ?? undefined }).then(() => { toast.success("Saved"); setName(null); setTitle(null); }, (e) => toast.error(errorMessage(e)))}>Save</Button>
          </div>
        </>
      )}
    </section>
  );
}

export default function SchoolTab() {
  const contact = useQuery(api.settings.contact, {});
  if (!contact) return <Skeleton className="h-72 w-full" />;
  return (
    <div className="space-y-6">
      <Form initial={contact} />
      <HandbookSettings />
      <CertificateArtwork />
    </div>
  );
}
