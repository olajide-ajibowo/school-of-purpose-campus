import { useEffect, useMemo, useState } from "react";
import { useAction, useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { CalendarClock, Eye, Mail, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { mondayLetterEmail } from "@/convex/engagement/content.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { cn } from "@/lib/utils.ts";

const err = (e: unknown, f: string) => (e instanceof ConvexError ? (e.data as { message: string }).message : f);
const MODES = [
  { id: "test", title: "Test", body: "Everything goes only to you. Nothing reaches students." },
  { id: "live", title: "Live", body: "Students get the welcome series, the Monday Letter and Purpose Hour reminders." },
  { id: "off", title: "Off", body: "Nothing is sent to anyone." },
] as const;

function when(ms: number) {
  return new Date(ms).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}

function LetterEditor() {
  const letters = useQuery(api.engagement.letters.list, {});
  const save = useMutation(api.engagement.letters.save);
  const schedule = useMutation(api.engagement.letters.schedule);
  const unschedule = useMutation(api.engagement.letters.unschedule);
  const remove = useMutation(api.engagement.letters.remove);
  const sendTest = useAction(api.engagement.letters.sendTest);
  const [id, setId] = useState<Id<"mondayLetters"> | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  const current = letters?.find((l) => l._id === id) ?? null;
  const locked = current?.status === "sending" || current?.status === "sent";
  useEffect(() => { if (current) { setTitle(current.title); setBody(current.body); } }, [current?._id]); // eslint-disable-line react-hooks/exhaustive-deps

  const preview = useMemo(() => mondayLetterEmail({ title: title || "Your title", body: body || "Your letter appears here.\n\nEach blank line starts a new paragraph." }, {
    firstName: "Grace", studentCount: 0, joinedThisWeek: 0, tribes: [], purposeHour: null, blueprintWritten: 0, blueprintTotal: 13,
  }).html, [title, body]);

  const run = async (fn: () => Promise<unknown>, ok: string) => { setBusy(true); try { await fn(); toast.success(ok); } catch (e) { toast.error(err(e, "That did not work.")); } finally { setBusy(false); } };
  const saveNow = async () => { const newId = await save({ id: id ?? undefined, title, body }); setId(newId as Id<"mondayLetters">); return newId as Id<"mondayLetters">; };

  return (
    <section className="space-y-4 rounded-2xl border bg-card p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">The Monday Letter</h3>
          <p className="text-sm text-muted-foreground">Write it here. It goes out on Monday at 9am Lagos time, with each student's campus highlights underneath.</p>
        </div>
        <Button variant="secondary" size="sm" onClick={() => { setId(null); setTitle(""); setBody(""); }}>New letter</Button>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <div className="space-y-3">
          <div className="space-y-1.5">
            <label htmlFor="letter-title" className="text-sm font-medium">Title</label>
            <Input id="letter-title" value={title} onChange={(e) => setTitle(e.target.value)} disabled={locked} placeholder="On waiting seasons" maxLength={120} />
            <p className="text-xs text-muted-foreground">The subject line will read “Olajide: {title || "…"}”.</p>
          </div>
          <div className="space-y-1.5">
            <label htmlFor="letter-body" className="text-sm font-medium">Your letter</label>
            <Textarea id="letter-body" value={body} onChange={(e) => setBody(e.target.value)} disabled={locked} rows={14}
              placeholder={"Write as you would to one person.\n\nLeave a blank line between paragraphs. Use **double stars** for bold and *single stars* for italics."} />
            <p className="text-xs text-muted-foreground">“Dear {"{first name}"},” is added at the top for you.</p>
          </div>
          {current && <p className="text-sm">Status: <strong>{current.status === "scheduled" && current.sendAt ? `scheduled for ${when(current.sendAt)}` : current.status === "sending" ? `sending (${current.sentCount} so far)` : current.status === "sent" ? `sent to ${current.sentCount}` : "draft"}</strong></p>}
          {!locked && (
            <div className="flex flex-wrap gap-2">
              <Button variant="secondary" disabled={busy} onClick={() => void run(saveNow, "Saved")}>Save draft</Button>
              <Button variant="secondary" disabled={busy} onClick={() => void run(async () => { const lid = await saveNow(); await sendTest({ id: lid }); }, "Test sent to your email")}><Mail className="size-4" /> Send me a test</Button>
              {current?.status === "scheduled"
                ? <Button variant="outline" disabled={busy} onClick={() => void run(() => unschedule({ id: current._id }), "Unscheduled")}>Unschedule</Button>
                : <Button disabled={busy} onClick={() => void run(async () => { const lid = await saveNow(); await schedule({ id: lid, when: "monday" }); }, "Scheduled for Monday, 9am")}><CalendarClock className="size-4" /> Schedule for Monday 9am</Button>}
              {current?.status === "scheduled" && <Button disabled={busy} onClick={() => { if (confirm("Send this letter now?")) void run(() => schedule({ id: current._id, when: "now" }), "Sending now"); }}><Send className="size-4" /> Send now</Button>}
              {current && <Button variant="ghost" disabled={busy} onClick={() => { if (confirm("Delete this draft?")) void run(async () => { await remove({ id: current._id }); setId(null); setTitle(""); setBody(""); }, "Deleted"); }}><Trash2 className="size-4" /></Button>}
            </div>
          )}
        </div>
        <div className="space-y-1.5">
          <p className="flex items-center gap-1.5 text-sm font-medium"><Eye className="size-4" /> Preview</p>
          <iframe title="Letter preview" srcDoc={preview} className="h-[560px] w-full rounded-xl border bg-white" />
        </div>
      </div>

      {letters && letters.length > 0 && (
        <div className="space-y-2 border-t pt-4">
          <p className="text-sm font-medium">Your letters</p>
          <ul className="divide-y rounded-xl border">
            {letters.map((l) => (
              <li key={l._id}>
                <button type="button" onClick={() => setId(l._id)} className={cn("flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-2.5 text-left text-sm hover:bg-secondary/60", l._id === id && "bg-secondary")}>
                  <span className="truncate font-medium">{l.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{l.status === "sent" ? `Sent to ${l.sentCount}` : l.status === "scheduled" && l.sendAt ? `Scheduled · ${when(l.sendAt)}` : l.status === "sending" ? "Sending" : "Draft"}</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}

export default function EngagementTab() {
  const s = useQuery(api.engagement.engine.settings, {});
  const setMode = useMutation(api.engagement.engine.setMode);
  const preview = useAction(api.engagement.engine.sendPreviews);
  const [busy, setBusy] = useState<string | null>(null);
  if (s === undefined) return <p className="text-muted-foreground">Loading…</p>;
  if (s === null) return <p className="text-muted-foreground">Only administrators can see this.</p>;

  const send = async (step?: string) => {
    setBusy(step ?? "all");
    try { const n = await preview({ step }); toast.success(`${n} email${n === 1 ? "" : "s"} sent to your inbox`); }
    catch (e) { toast.error(err(e, "Could not send the previews.")); }
    finally { setBusy(null); }
  };

  return (
    <div className="space-y-6">
      <section className="space-y-3 rounded-2xl border bg-card p-5">
        <h3 className="text-lg font-semibold">Who receives these emails</h3>
        <div className="grid gap-2 sm:grid-cols-3">
          {MODES.map((m) => (
            <button key={m.id} type="button" onClick={() => {
              if (m.id === "live" && !confirm("Switch on emails and reminders for all students?")) return;
              void setMode({ mode: m.id }).then(() => toast.success(`${m.title} mode`)).catch((e) => toast.error(err(e, "Could not change it.")));
            }}
              className={cn("cursor-pointer rounded-xl border p-4 text-left transition", s.mode === m.id ? "border-primary bg-primary/10 ring-1 ring-primary" : "hover:bg-secondary/60")}>
              <p className="font-semibold">{m.title}{s.mode === m.id ? " (on)" : ""}</p>
              <p className="mt-1 text-sm text-muted-foreground">{m.body}</p>
            </button>
          ))}
        </div>
        <p className="text-xs text-muted-foreground">{s.sentToday} of {s.dailyCap} engagement emails used in the last 24 hours. No one gets more than one every two days, and nothing is sent between 10pm and 7am Lagos time.</p>
      </section>

      <section className="space-y-3 rounded-2xl border bg-card p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-lg font-semibold">The welcome series</h3>
            <p className="text-sm text-muted-foreground">Sent to new students over their first two weeks. Each one is skipped if they've already done that thing.</p>
          </div>
          <Button disabled={!!busy} onClick={() => void send()}><Mail className="size-4" /> {busy === "all" ? "Sending…" : "Send me every email"}</Button>
        </div>
        <ul className="divide-y rounded-xl border">
          {s.steps.map((st) => (
            <li key={st.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm">
              <span>{st.label}</span>
              <Button size="sm" variant="ghost" disabled={!!busy} onClick={() => void send(st.id)}>{busy === st.id ? "Sending…" : "Send me this one"}</Button>
            </li>
          ))}
        </ul>
      </section>

      <LetterEditor />

      <section className="rounded-2xl border bg-card p-5 text-sm">
        <h3 className="text-lg font-semibold">Purpose Hour</h3>
        <p className="mt-1 text-muted-foreground">Created automatically every week for Sunday, 8pm Lagos time, with you as host. Phones get a reminder at 4pm and again 5 minutes before.</p>
        <p className="mt-2">{s.purposeHour ? <>Next: <strong>{new Date(s.purposeHour.startsAt).toLocaleString("en-GB", { weekday: "long", day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}</strong></> : "The next one will be created on Monday morning."}</p>
      </section>
    </div>
  );
}
