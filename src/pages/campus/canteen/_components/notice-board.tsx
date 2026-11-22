import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";

const GLASS = "rounded-2xl border border-foreground/10 bg-card/60 p-5 shadow-[0_8px_24px_-10px_rgb(0_0_0/0.2)] backdrop-blur-xl";

function fail(e: unknown) {
  toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong");
}

function StaffForms() {
  const postNotice = useMutation(api.campus.noticeboard.postNotice);
  const createPoll = useMutation(api.campus.noticeboard.createPoll);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [question, setQuestion] = useState("");
  const [options, setOptions] = useState("");
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <div className={`${GLASS} space-y-2`}>
        <h3 className="font-semibold">Post a notice or prompt</h3>
        <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Title" />
        <Textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Message or discussion question" />
        <div className="flex gap-2">
          <Button onClick={async () => { try { await postNotice({ kind: "notice", title, body }); setTitle(""); setBody(""); } catch (e) { fail(e); } }}>Post notice</Button>
          <Button variant="secondary" onClick={async () => { try { await postNotice({ kind: "prompt", title, body }); setTitle(""); setBody(""); } catch (e) { fail(e); } }}>Post prompt</Button>
        </div>
      </div>
      <div className={`${GLASS} space-y-2`}>
        <h3 className="font-semibold">Start a poll</h3>
        <Input value={question} onChange={(e) => setQuestion(e.target.value)} placeholder="Question" />
        <Textarea value={options} onChange={(e) => setOptions(e.target.value)} placeholder="One option per line (2 to 6)" />
        <Button onClick={async () => { try { await createPoll({ question, options: options.split("\n") }); setQuestion(""); setOptions(""); } catch (e) { fail(e); } }}>Create poll</Button>
      </div>
    </div>
  );
}

export default function NoticeBoard() {
  const data = useQuery(api.campus.noticeboard.board, {});
  const vote = useMutation(api.campus.noticeboard.vote);
  const closePoll = useMutation(api.campus.noticeboard.closePoll);
  const removeNotice = useMutation(api.campus.noticeboard.removeNotice);
  const { isStaff } = useViewer();

  if (data === undefined) return <Skeleton className="h-32 w-full" />;
  return (
    <div className="space-y-4">
      {isStaff && <StaffForms />}
      <h2 className="text-xl font-semibold">Noticeboard</h2>
      {data.notices.length === 0 && <p className="text-sm text-muted-foreground">Nothing pinned yet.</p>}
      {data.notices.map((n) => (
        <div key={n._id} className={GLASS}>
          <p className="text-xs font-semibold uppercase tracking-widest text-primary">{n.kind === "prompt" ? "Conversation prompt" : "Notice"}</p>
          <p className="font-semibold">{n.title}</p>
          <p className="whitespace-pre-wrap text-sm text-muted-foreground">{n.body}</p>
          {isStaff && <Button className="mt-2" size="sm" variant="ghost" onClick={() => removeNotice({ noticeId: n._id })}>Remove</Button>}
        </div>
      ))}
      {data.polls.map((p) => {
        const total = p.counts.reduce((a, b) => a + b, 0);
        return (
          <div key={p._id} className={`${GLASS} space-y-3`}>
            <p className="font-semibold">{p.question} {!p.open && <span className="text-xs text-muted-foreground">(closed)</span>}</p>
            {p.options.map((o, i) => (
              <button
                key={o}
                disabled={!p.open}
                onClick={() => vote({ pollId: p._id, optionIndex: i }).catch(fail)}
                className="block w-full cursor-pointer space-y-1 text-left disabled:cursor-default"
              >
                <div className="flex justify-between text-sm">
                  <span className={p.myVote === i ? "font-semibold text-primary" : ""}>{o}{p.myVote === i ? " (your vote)" : ""}</span>
                  <span>{p.counts[i]}</span>
                </div>
                <Progress value={total ? (p.counts[i] / total) * 100 : 0} />
              </button>
            ))}
            {isStaff && p.open && <Button size="sm" variant="secondary" onClick={() => closePoll({ pollId: p._id })}>Close poll</Button>}
          </div>
        );
      })}
    </div>
  );
}
