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
      className="h-full rounded-3xl border bg-card p-6 shadow-sm"
    >
      <div className="mb-4 flex items-center gap-2">
        <h2 id="notice-board" className="flex items-center gap-2 font-sans text-sm font-semibold text-muted-foreground"><Megaphone className="size-4 text-primary" aria-hidden="true" /> Notice board</h2>
        {isStaff && !adding && <Button size="sm" variant="ghost" className="ml-auto rounded-full text-primary" onClick={() => setAdding(true)}><Plus className="size-4" /> Pin something</Button>}
      </div>
      {adding && <div className="mb-4"><StaffForms onDone={() => setAdding(false)} /></div>}
      {empty ? (
        <p className="rounded-2xl bg-secondary/60 p-4 text-sm text-muted-foreground">Nothing pinned yet. Check back soon.</p>
      ) : (
        <div className="grid gap-3">
          {notes.map((n) => (
            <article key={n.id} className="relative rounded-2xl bg-secondary/70 px-4 py-3.5">
              <p className="text-xs font-bold uppercase tracking-wide text-emerald-700 dark:text-accent">{n.label}</p>
              <h3 className="mt-0.5 font-sans text-base font-semibold">{n.title}</h3>
              <p className="mt-0.5 line-clamp-5 whitespace-pre-wrap text-sm text-muted-foreground">{n.body}</p>
              {n.removable && <button type="button" onClick={n.removable} className="absolute right-3 top-3 cursor-pointer text-muted-foreground hover:text-red-600" aria-label="Take down notice"><Trash2 className="size-3.5" /></button>}
            </article>
          ))}
          {polls.map((p) => {
            const total = p.counts.reduce((a, b) => a + b, 0);
            return (
              <article key={p._id} className="relative rounded-2xl border px-4 py-3.5">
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
