import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { AlertTriangle, ArrowLeft, ArrowRight, Check, ClipboardList, Download, Loader2, Lock, PenLine, Printer, RotateCw } from "lucide-react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { useSearchParams } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import ReviewPanel from "./_components/review-panel.tsx";
import TrackerView from "./_components/tracker-view.tsx";
import RoutineView from "./_components/routine-view.tsx";
import CapstoneView from "./_components/capstone-view.tsx";
import BlueprintDocument from "./_components/blueprint-document.tsx";
import { BLUEPRINT_ITEMS } from "./_lib/items.ts";
import { GUIDANCE } from "./_lib/guidance.ts";
import { downloadBlueprintText, printBlueprint } from "./_lib/print.ts";

type Props = { initial: Record<string, string>; status: string; feedback?: string; name: string };
type SaveState = "idle" | "saving" | "saved" | "failed";

const TOTAL = BLUEPRINT_ITEMS.length;
const REVIEW = TOTAL; // the step index after the last item

function Editor({ initial, status, feedback, name }: Props) {
  const save = useMutation(api.blueprint.save);
  const [items, setItems] = useState<Record<string, string>>(initial);
  const [step, setStep] = useState(0);
  const [state, setState] = useState<SaveState>("idle");
  const latest = useRef(items);
  const timer = useRef<number | undefined>(undefined);

  const locked = status === "submitted" || status === "under_review";

  const flush = async () => {
    window.clearTimeout(timer.current);
    setState("saving");
    try {
      await save({ items: latest.current });
      setState("saved");
    } catch (e) {
      setState("failed");
      if (e instanceof ConvexError) toast.error((e.data as { message: string }).message);
    }
  };

  const change = (key: string, value: string) => {
    const next = { ...items, [key]: value };
    latest.current = next;
    setItems(next);
    setState("saving");
    // Autosave shortly after the student stops typing.
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(flush, 800);
  };

  // Warn before closing the tab while a save is pending or has failed.
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (state === "saving" || state === "failed") e.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [state]);

  const go = (n: number) => {
    if (state === "saving" && !locked) void flush();
    setStep(Math.max(0, Math.min(REVIEW, n)));
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const done = BLUEPRINT_ITEMS.filter((b) => (items[b.key] ?? "").trim()).length;
  const item = BLUEPRINT_ITEMS[step];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Lock className="size-4" /> Private. Only you and your reviewing lecturers can see this.
        </p>
        {!locked && (
          <p className={cn("flex items-center gap-1 text-sm", state === "failed" ? "text-destructive" : "text-muted-foreground")} role="status">
            {state === "saving" && <><Loader2 className="size-4 animate-spin" /> Saving...</>}
            {state === "saved" && <><Check className="size-4 text-chart-2" /> All changes saved</>}
            {state === "failed" && (
              <>
                <AlertTriangle className="size-4" /> Not saved yet. Your text is still here.
                <Button size="sm" variant="secondary" onClick={() => void flush()}><RotateCw className="size-3" /> Retry</Button>
              </>
            )}
          </p>
        )}
      </div>

      <ReviewPanel status={status} feedback={feedback} filled={done} />

      <div className="space-y-2">
        <div className="flex items-center gap-3">
          <Progress value={(done / TOTAL) * 100} />
          <span className="shrink-0 text-xs font-semibold uppercase tracking-widest text-muted-foreground">{done}/{TOTAL} written</span>
        </div>
        <div className="flex flex-wrap gap-1.5" aria-label="Jump to a step">
          {BLUEPRINT_ITEMS.map((b, i) => (
            <button
              key={b.key}
              type="button"
              aria-label={`Step ${i + 1}: ${b.title}`}
              aria-current={step === i}
              onClick={() => go(i)}
              className={cn(
                "size-8 cursor-pointer rounded-full border text-xs font-semibold",
                step === i ? "border-primary bg-primary text-primary-foreground" : items[b.key]?.trim() ? "border-chart-2 bg-chart-2/15" : "bg-card",
              )}
            >
              {i + 1}
            </button>
          ))}
          <button
            type="button"
            aria-label="Review"
            onClick={() => go(REVIEW)}
            className={cn("flex h-8 cursor-pointer items-center gap-1 rounded-full border px-3 text-xs font-semibold", step === REVIEW ? "border-primary bg-primary text-primary-foreground" : "bg-card")}
          >
            <ClipboardList className="size-3" /> Review
          </button>
        </div>
      </div>

      {item ? (
        <div className="space-y-3 rounded-2xl border bg-card p-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Step {step + 1} of {TOTAL}</p>
          <h2 className="text-2xl font-semibold tracking-tight">{item.title}</h2>
          <p className="border-l-2 border-accent pl-3 text-sm leading-relaxed text-muted-foreground">{item.definition}</p>
          {GUIDANCE[item.key] && <p className="rounded-lg bg-muted/60 p-3 text-sm"><span className="font-semibold">How to approach it: </span>{GUIDANCE[item.key]}</p>}
          <Textarea
            key={item.key}
            rows={8}
            disabled={locked}
            value={items[item.key] ?? ""}
            onChange={(e) => change(item.key, e.target.value)}
            placeholder="Write in your own words..."
            aria-label={item.title}
          />
        </div>
      ) : (
        <div className="space-y-4 rounded-2xl border bg-card p-5">
          <h2 className="text-2xl font-semibold tracking-tight">Review your Blueprint</h2>
          <p className="text-sm text-muted-foreground">Read through each step before you submit. Select a step to change it.</p>
          <ol className="space-y-3">
            {BLUEPRINT_ITEMS.map((b, i) => (
              <li key={b.key} className="rounded-xl border p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-semibold">{i + 1}. {b.title}</p>
                  <Button size="sm" variant="ghost" onClick={() => go(i)}>{locked ? "View" : "Edit"}</Button>
                </div>
                <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground">{items[b.key]?.trim() || <span className="italic">Not yet written</span>}</p>
              </li>
            ))}
          </ol>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={() => { if (!printBlueprint(items, name)) toast.error("Allow pop-ups to print"); }}><Printer className="size-4" /> Print</Button>
            <Button variant="secondary" onClick={() => downloadBlueprintText(items)}><Download className="size-4" /> Download text</Button>
          </div>
          <p className="text-xs text-muted-foreground">
            {done < TOTAL ? `${TOTAL - done} step(s) are still empty. ` : ""}
            Use the Submit button at the top of this page when you are ready. After submitting, your Blueprint is locked until a lecturer returns it.
          </p>
        </div>
      )}

      <div className="flex justify-between gap-2">
        <Button variant="secondary" onClick={() => go(step - 1)} disabled={step === 0}><ArrowLeft className="size-4" /> Previous</Button>
        <Button onClick={() => go(step + 1)} disabled={step === REVIEW}>{step === TOTAL - 1 ? "Review" : "Next"} <ArrowRight className="size-4" /></Button>
      </div>
    </div>
  );
}

export default function BlueprintPage() {
  const doc = useQuery(api.blueprint.getMine, {});
  const me = useQuery(api.users.myProfile, {});
  const [params, setParams] = useSearchParams();
  const tab = params.get("tab") ?? "document";
  const setTab = (t: string) => setParams({ tab: t }, { replace: true });
  const name = me?.displayName ?? me?.name ?? "";
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <header className="relative overflow-hidden rounded-3xl bg-[linear-gradient(140deg,var(--sidebar),var(--primary))] p-6 text-sidebar-foreground shadow-lg sm:p-8">
        <PenLine className="pointer-events-none absolute -bottom-6 -right-4 size-40 -rotate-12 text-white/5" aria-hidden="true" />
        <p className="text-sm text-accent">Blueprint Studio</p>
        <h1 className="font-serif text-4xl font-semibold tracking-tight">My Prophetic Blueprint</h1>
        <p className="mt-1 max-w-xl text-sidebar-foreground/80">Build it one item at a time as each course reaches it. Everything saves as you write, and only you and your reviewing lecturers can see it.</p>
      </header>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="w-full">
          <TabsTrigger value="document">My Blueprint</TabsTrigger>
          <TabsTrigger value="tracker">Tracker</TabsTrigger>
          <TabsTrigger value="routine">Routine</TabsTrigger>
          <TabsTrigger value="capstone">Capstone</TabsTrigger>
          <TabsTrigger value="studio">Studio</TabsTrigger>
        </TabsList>
        <TabsContent value="document" className="pt-3">
          {doc === undefined || me === undefined ? <Skeleton className="h-96 w-full rounded-3xl" /> : (
            <BlueprintDocument items={doc?.items ?? {}} name={name} status={doc?.status ?? "draft"} reviewerName={doc?.reviewerName} onEdit={() => setTab("tracker")} />
          )}
        </TabsContent>
        <TabsContent value="tracker" className="pt-3">
          {me === undefined ? <Skeleton className="h-60 w-full" /> : <TrackerView name={name} />}
        </TabsContent>
        <TabsContent value="routine" className="pt-3"><RoutineView /></TabsContent>
        <TabsContent value="capstone" className="pt-3"><CapstoneView onOpenTracker={() => setTab("tracker")} /></TabsContent>
        <TabsContent value="studio" className="pt-3">
          {doc === undefined || me === undefined ? (
            <Skeleton className="h-60 w-full" />
          ) : (
            <Editor initial={doc?.items ?? {}} status={doc?.status ?? "draft"} feedback={doc?.feedback} name={name} />
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
