import { useMemo, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ExternalLink, ImageUp, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion.tsx";
import { errorMessage } from "@/hooks/use-action.ts";
import { SITE_FIELDS, type SiteField } from "@/lib/site-content.ts";

const PAGE_LINKS: Record<string, string> = { "Home page": "/", "About page": "/about" };

function FieldEditor({ field, saved, changedBy }: { field: SiteField; saved: string | undefined; changedBy?: string }) {
  const saveText = useMutation(api.site.content.saveText);
  const saveImage = useMutation(api.site.content.saveImage);
  const uploadUrl = useMutation(api.site.content.generateUploadUrl);
  const reset = useMutation(api.site.content.reset);
  const current = saved ?? field.default;
  const [value, setValue] = useState(current);
  const [busy, setBusy] = useState(false);
  const dirty = value !== current;
  const custom = saved !== undefined;

  const run = async (fn: () => Promise<unknown>, done: string) => {
    setBusy(true);
    try { await fn(); toast.success(done); } catch (e) { toast.error(errorMessage(e)); } finally { setBusy(false); }
  };

  const upload = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) return toast.error("Please use a picture under 5 MB");
    await run(async () => {
      const url = await uploadUrl({});
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": file.type }, body: file });
      if (!res.ok) throw new Error("Upload failed");
      const { storageId } = (await res.json()) as { storageId: string };
      await saveImage({ key: field.key, storageId: storageId as never });
    }, "Picture updated");
  };

  return (
    <div className="space-y-1.5 rounded-xl border bg-card/60 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Label htmlFor={field.key} className="font-medium">{field.label}</Label>
        {custom && <Badge variant="secondary" title={changedBy ? `Changed by ${changedBy}` : undefined}>Changed</Badge>}
      </div>
      {field.kind === "image" ? (
        <div className="flex flex-wrap items-center gap-3">
          {current && <img src={current} alt="" className="h-20 w-32 rounded-lg object-cover" />}
          <Button asChild variant="secondary" size="sm" disabled={busy}>
            <label className="cursor-pointer">
              <ImageUp className="size-4" /> Upload new picture
              <input id={field.key} type="file" accept="image/*" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) void upload(file); e.target.value = ""; }} />
            </label>
          </Button>
        </div>
      ) : field.kind === "long" ? (
        <Textarea id={field.key} value={value} onChange={(e) => setValue(e.target.value)} rows={Math.min(10, Math.max(3, Math.ceil(value.length / 90)))} />
      ) : (
        <Input id={field.key} type={field.kind === "link" ? "url" : "text"} value={value} onChange={(e) => setValue(e.target.value)} placeholder={field.kind === "link" ? "https://..." : undefined} />
      )}
      <div className="flex flex-wrap gap-2">
        {field.kind !== "image" && (
          <Button size="sm" disabled={!dirty || busy} onClick={() => void run(() => saveText({ key: field.key, text: value }), "Saved. It is live on the website.")}>
            <Save className="size-4" /> Save
          </Button>
        )}
        {custom && (
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => void run(async () => { await reset({ key: field.key }); setValue(field.default); }, "Back to the original")}>
            <RotateCcw className="size-4" /> Use original
          </Button>
        )}
        {dirty && field.kind !== "image" && <Button size="sm" variant="ghost" onClick={() => setValue(current)}>Undo</Button>}
      </div>
    </div>
  );
}

export default function WebsiteTab() {
  const saved = useQuery(api.site.content.all, {});
  const changes = useQuery(api.site.content.changes, {});
  const pages = useMemo(() => [...new Set(SITE_FIELDS.map((x) => x.page))], []);
  const [page, setPage] = useState(pages[0]);
  if (saved === undefined) return <Skeleton className="h-64 rounded-2xl" />;
  const fields = SITE_FIELDS.filter((x) => x.page === page);
  const sections = [...new Set(fields.map((x) => x.section))];
  const by = new Map((changes ?? []).map((c) => [c.key, c.updatedBy ?? undefined]));
  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">Change the words and pictures on the public website. Each change goes live as soon as you save it. "Use original" puts back the first version.</p>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Tabs value={page} onValueChange={setPage}>
          <TabsList>{pages.map((p) => <TabsTrigger key={p} value={p}>{p}</TabsTrigger>)}</TabsList>
        </Tabs>
        {PAGE_LINKS[page] && <Button asChild variant="ghost" size="sm"><a href={PAGE_LINKS[page]} target="_blank" rel="noreferrer"><ExternalLink className="size-4" /> View page</a></Button>}
      </div>
      <Accordion type="multiple" defaultValue={[sections[0]]} className="space-y-2">
        {sections.map((sec) => (
          <AccordionItem key={sec} value={sec} className="rounded-2xl border px-4">
            <AccordionTrigger className="text-base font-semibold">{sec}</AccordionTrigger>
            <AccordionContent className="space-y-3">
              {fields.filter((x) => x.section === sec).map((x) => <FieldEditor key={x.key} field={x} saved={saved[x.key]} changedBy={by.get(x.key)} />)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
