import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Megaphone, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";

function fail(e: unknown) {
  toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong");
}

// Paper colours for pinned notes, chosen by position so the board looks hand-pinned.
const PAPER = ["#ffffff", "oklch(0.97 0.03 150)", "oklch(0.97 0.02 305)", "#ffffff", "oklch(0.95 0.05 150)"];
const TILT = ["-rotate-1", "rotate-1", "-rotate-[0.6deg]", "rotate-[0.8deg]", "rotate-0"];
const PIN = ["var(--primary)", "var(--chart-2)", "var(--chart-1)", "var(--chart-2)", "var(--primary)"];

function Pin({ color }: { color: string }) {
  return <span aria-hidden="true" className="absolute left-1/2 top-1.5 size-3.5 -translate-x-1/2 rounded-full shadow-[0_2px_2px_rgb(0_0_0/0.35)]" style={{ background: `radial-gradient(circle at 35% 35%, #fff8, ${color} 45%)` }} />;
}

function StaffForms({ onDone }: { onDone: () => void }) {
  const postNotice = useMutation(api.campus.noticeboard.postNotice);
  const createPoll = useMutation(api.campus.noticeboard.createPoll);
  const [mode, setMode] = useState<"notice" | "poll">("notice");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState("");
  return (
    <div className="space-y-3 rounded-2xl bg-card p-4 shadow-sm">
      <div className="flex gap-2">
        <Button size="sm" variant={mode === "notice" ? "default" : "ghost"} onClick={() => setMode("notice")}>Notice</Button>
        <Button size="sm" variant={mode === "poll" ? "default" : "ghost"} onClick={() => setMode("poll")}>Poll</Button>
        <Button size="icon" variant="ghost" className="ml-auto" aria-label="Close" onClick={onDone}><X className="size-4" /></Button>
      </div>
      {mode === "notice" ? (
        <>
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" aria-label="Notice title" />
          <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message, or a question for students to discuss" aria-label="Notice message" />
          <div className="flex gap-2">
            <Button onClick={() => void postNotice({ kind: "notice", title, body }).then(() => { setTitle(""); setBody(""); onDone(); toast.success("Pinned to the notice board"); }).catch(fail)}>Pin notice</Button>
            <Button variant="secondary" onClick={() => void postNotice({ kind: "prompt", title, body }).then(() => { setTitle(""); setBody(""); onDone(); toast.success("Pinned to the notice board"); }).catch(fail)}>Pin as discussion prompt</Button>
          </div>
        </>
      ) : (
        <>
          <Input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Question" aria-label="Poll question" />
          <Textarea value={options} onChange={(e) => setOptions(e.target.value)} placeholder="One option per line (2 to 6)" aria-label="Poll options" />
          <Button onClick={() => void createPoll({ question, options: options.split("\n") }).then(() => { setQuestion(""); setOptions(""); onDone(); toast.success("Poll pinned"); }).catch(fail)}>Pin poll</Button>
        </>
      )}
    </div>
  );
}

// School announcements, staff notices and polls, pinned to one cork board.
export default function NoticeBoard() {
  const data = useQuery(api.campus.noticeboard.board, {});
  const news = useQuery(api.announcements.list, {});
  const vote = useMutation(api.campus.noticeboard.vote);
  const closePoll = useMutation(api.campus.noticeboard.closePoll);
  const removeNotice = useMutation(api.campus.noticeboard.removeNotice);
  const { isStaff } = useViewer();
  const [adding, setAdding] = useState(false);

  if (data === undefined || news === undefined) return <Skeleton className="h-56 w-full rounded-3xl" />;
  const notes = [
    ...news.slice(0, 3).map((a) => ({ id: a._id as string, label: "From the school", title: a.title, body: a.body, removable: null as null | (() => void) })),
    ...data.notices.slice(0, 6).map((n) => ({ id: n._id as string, label: n.kind === "prompt" ? "Let's discuss" : "Notice", title: n.title, body: n.body, removable: isStaff ? () => void removeNotice({ noticeId: n._id }) : null })),
  ];
  const polls = data.polls.filter((p) => p.open).slice(0, 2);
  const empty = notes.length === 0 && polls.length === 0;

  return (
    <section
      aria-labelledby="notice-board"
      className="rounded-3xl p-4 shadow-inner sm:p-5"
      style={{ backgroundColor: "var(--secondary)", backgroundImage: "radial-gradient(color-mix(in oklab, var(--primary) 12%, transparent) 1px, transparent 1.3px)", backgroundSize: "14px 14px" }}
    >
      <div className="mb-4 flex items-center gap-2">
        <h2 id="notice-board" className="flex items-center gap-2 rounded-full bg-primary px-4 py-1.5 font-serif text-lg font-semibold text-primary-foreground shadow"><Megaphone className="size-4 text-accent" aria-hidden="true" /> Notice board</h2>
        {isStaff && !adding && <Button size="sm" className="ml-auto rounded-full bg-card text-primary hover:bg-card/90" onClick={() => setAdding(true)}><Plus className="size-4" /> Pin something</Button>}
      </div>
      {adding && <div className="mb-4"><StaffForms onDone={() => setAdding(false)} /></div>}
      {empty ? (
        <p className="rounded-2xl bg-card p-4 text-sm text-muted-foreground shadow">Nothing pinned yet. Check back soon.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {notes.map((n, i) => (
            <article key={n.id} className={cn("relative rounded-md px-4 pb-4 pt-6 text-[oklch(0.24_0.06_305)] shadow-[0_6px_14px_-6px_rgb(0_0_0/0.45)]", TILT[i % TILT.length])} style={{ backgroundColor: PAPER[i % PAPER.length] }}>
              <Pin color={PIN[i % PIN.length]} />
              {/* The notes are paper-coloured in both day and night view, so the ink stays dark. */}
              <p className="text-xs font-semibold text-[oklch(0.45_0.04_305)]">{n.label}</p>
              <h3 className="font-serif text-lg font-semibold leading-snug">{n.title}</h3>
              <p className="mt-1 line-clamp-5 whitespace-pre-wrap text-sm">{n.body}</p>
              {n.removable && <button type="button" onClick={n.removable} className="absolute right-2 top-2 cursor-pointer text-[oklch(0.45_0.04_305)] hover:text-red-600" aria-label="Take down notice"><Trash2 className="size-3.5" /></button>}
            </article>
          ))}
          {polls.map((p, j) => {
            const total = p.counts.reduce((a, b) => a + b, 0);
            const i = notes.length + j;
            return (
              <article key={p._id} className={cn("relative rounded-md bg-card px-4 pb-4 pt-6 text-foreground shadow-[0_6px_14px_-6px_rgb(0_0_0/0.45)]", TILT[i % TILT.length])}>
                <Pin color={PIN[i % PIN.length]} />
                <p className="text-xs font-semibold text-muted-foreground">Poll · {total} {total === 1 ? "vote" : "votes"}</p>
                <h3 className="font-serif text-lg font-semibold leading-snug">{p.question}</h3>
                <div className="mt-2 space-y-1.5">
                  {p.options.map((o, k) => {
                    const pct = total ? Math.round((p.counts[k] / total) * 100) : 0;
                    return (
                      <button key={o} type="button" onClick={() => void vote({ pollId: p._id, optionIndex: k }).catch(fail)} className={cn("relative block w-full cursor-pointer overflow-hidden rounded-lg border px-3 py-1.5 text-left text-sm", p.myVote === k ? "border-primary font-semibold" : "border-border")}>
                        <span className="absolute inset-y-0 left-0 bg-accent/45" style={{ width: `${pct}%` }} aria-hidden="true" />
                        <span className="relative flex justify-between"><span>{o}</span><span>{pct}%</span></span>
                      </button>
                    );
                  })}
                </div>
                {isStaff && <Button size="sm" variant="ghost" className="mt-2" onClick={() => void closePoll({ pollId: p._id })}>Close poll</Button>}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
