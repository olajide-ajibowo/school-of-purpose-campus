import { useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Link } from "react-router-dom";
import { Check, Download, Lock, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api.js";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { errorMessage } from "@/hooks/use-action.ts";
import { ITEM_STATUS_LABEL, type ItemStatus } from "@/convex/lib/journey.ts";
import { cn } from "@/lib/utils.ts";
import { BLUEPRINT_ITEMS } from "../_lib/items.ts";

type Tracker = NonNullable<FunctionReturnType<typeof api.journey.tracker.mineTracker>>;
type Item = Tracker["items"][number];

const titleOf = (key: string) => BLUEPRINT_ITEMS.find((b) => b.key === key)?.title ?? key;
const STATUS_STYLE: Record<ItemStatus, string> = {
  not_started: "bg-muted text-muted-foreground",
  drafted: "bg-chart-4/30 text-foreground",
  finalised: "bg-secondary text-secondary-foreground",
};

function ItemCard({ item, index, locked }: { item: Item; index: number; locked: boolean }) {
  const saveItem = useMutation(api.journey.tracker.saveItem);
  const setStatus = useMutation(api.journey.tracker.setItemStatus);
  const [text, setText] = useState(item.text);
  const [state, setState] = useState<"idle" | "saving" | "saved" | "failed">("idle");
  const timer = useRef<number | undefined>(undefined);
  const def = BLUEPRINT_ITEMS.find((b) => b.key === item.key);
  const disabled = locked || !item.reached;

  const flush = async (value: string) => {
    try {
      await saveItem({ key: item.key, text: value });
      setState("saved");
    } catch (e) {
      setState("failed");
      toast.error(errorMessage(e));
    }
  };
  const change = (value: string) => {
    setText(value);
    setState("saving");
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => void flush(value), 800);
  };

  return (
    <li id={`item-${item.key}`} className={cn("space-y-3 rounded-2xl border bg-card p-4 sm:p-5", !item.reached && "opacity-55")}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-serif text-lg font-semibold">{index + 1}. {def?.title}</p>
          <p className="text-xs text-muted-foreground">
            Drafted in {item.draftedIn}{item.draftNote ? ` (${item.draftNote})` : ""} · Finalised in {item.finalNote ? `${item.finalisedIn}, ${item.finalNote}` : item.finalisedIn}
          </p>
        </div>
        <span className={cn("rounded-full px-2.5 py-0.5 text-xs font-semibold", STATUS_STYLE[item.status])}>{ITEM_STATUS_LABEL[item.status]}</span>
      </div>
      {!item.reached ? (
        <p className="flex items-center gap-2 text-sm text-muted-foreground"><Lock className="size-4" /> Opens when you reach course {item.draftedIn}.</p>
      ) : (
        <>
          <p className="border-l-2 border-accent pl-3 text-sm text-muted-foreground">{def?.definition}</p>
          <Textarea rows={4} value={text} disabled={disabled} onChange={(e) => change(e.target.value)} aria-label={def?.title} placeholder="Write in your own words..." />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <ToggleGroup
              type="single"
              size="sm"
              variant="outline"
              value={item.status}
              disabled={disabled || !text.trim()}
              onValueChange={(v) => v && setStatus({ key: item.key, status: v as ItemStatus }).catch((e: unknown) => toast.error(errorMessage(e)))}
            >
              <ToggleGroupItem value="drafted" className="px-3">Drafted</ToggleGroupItem>
              <ToggleGroupItem value="finalised" className="px-3">Finalised</ToggleGroupItem>
            </ToggleGroup>
            <span className="flex items-center gap-1 text-xs text-muted-foreground" role="status">
              {state === "saving" && <><Loader2 className="size-3 animate-spin" /> Saving...</>}
              {state === "saved" && <><Check className="size-3 text-chart-2" /> Saved</>}
              {state === "failed" && <span className="text-destructive">Not saved. Keep typing to retry.</span>}
            </span>
          </div>
        </>
      )}
    </li>
  );
}

export function CoursePrompts({ prompts }: { prompts: Tracker["prompts"] }) {
  if (!prompts.length) return null;
  return (
    <div className="space-y-2">
      {prompts.map((p) => (
        <a key={p.code} href={`#item-${p.keys[0]}`} className="flex items-start gap-3 rounded-xl border border-accent bg-accent/15 p-3 text-sm">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-primary" />
          <span>You've finished {p.code}. Add your {p.keys.map(titleOf).join(" and ")} to your blueprint.</span>
        </a>
      ))}
    </div>
  );
}

export default function TrackerView({ name }: { name: string }) {
  const t = useQuery(api.journey.tracker.mineTracker, {});
  const [busy, setBusy] = useState(false);
  if (t === undefined) return <div className="space-y-3">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}</div>;
  if (t === null) return null;
  const locked = t.blueprintStatus === "submitted" || t.blueprintStatus === "under_review";
  const drafted = t.items.filter((i) => i.status !== "not_started").length;
  const finalised = t.items.filter((i) => i.status === "finalised").length;

  const download = async () => {
    setBusy(true);
    try {
      const { buildDraftBlueprintPdf } = await import("../_lib/pdf.ts");
      const items = Object.fromEntries(t.items.map((i) => [i.key, i.text]));
      const status = Object.fromEntries(t.items.map((i) => [i.key, ITEM_STATUS_LABEL[i.status]]));
      (await buildDraftBlueprintPdf(items, status, name)).save("my-prophetic-blueprint.pdf");
    } catch {
      toast.error("Could not create the PDF");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="space-y-3 rounded-2xl bg-sidebar p-4 text-sidebar-foreground sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="font-serif text-2xl font-semibold">{drafted} of 13 drafted</p>
            <p className="text-sm opacity-80">{finalised} finalised · Private to you, your lecturer and admins</p>
          </div>
          <Button size="sm" variant="secondary" onClick={() => void download()} disabled={busy}>
            {busy ? <Loader2 className="animate-spin" /> : <Download />} Download my blueprint (PDF)
          </Button>
        </div>
        <Progress value={(drafted / 13) * 100} className="bg-sidebar-accent" />
      </div>
      {locked && <Badge variant="secondary">Your Blueprint is with a lecturer. Editing opens again once it is returned.</Badge>}
      <CoursePrompts prompts={t.prompts} />
      <p className="text-sm text-muted-foreground">
        Need the paper version? Download the Clean Sheet from <Link to="/learn" className="text-primary underline">course 1.2</Link>. Greyed items open as you reach their course.
      </p>
      <ol className="space-y-3">
        {t.items.map((item, i) => <ItemCard key={item.key} item={item} index={i} locked={locked} />)}
      </ol>
    </div>
  );
}
