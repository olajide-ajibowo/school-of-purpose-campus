import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowUpRight, CheckCheck, RotateCcw, Send } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";
import { fmtDateTime } from "@/lib/dates.ts";

export default function ThreadView({ conversationId }: { conversationId: Id<"conversations"> }) {
  const data = useQuery(api.chat.threads.thread, { conversationId });
  const send = useMutation(api.chat.threads.send);
  const markRead = useMutation(api.chat.threads.markRead);
  const setStatus = useMutation(api.chat.threads.setStatus);
  const { isStaff } = useViewer();
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const count = data?.messages.length ?? 0;
  const unread = data ? (data.viewerIsStudent ? data.conversation.studentUnread : data.conversation.staffUnread) : 0;

  // Opening a thread (or receiving a message while it is open) clears its unread count.
  useEffect(() => {
    if (unread > 0 || (data && !data.viewerIsStudent && !data.conversation.staffLastReadAt)) void markRead({ conversationId });
  }, [unread, data, conversationId, markRead]);
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [count]);

  if (data === undefined) return <Skeleton className="h-80 w-full" />;
  const { conversation: c, messages } = data;
  const lastMine = [...messages].reverse().find((m) => m.fromStaff !== data.viewerIsStudent);

  const submit = async () => {
    setBusy(true);
    try {
      await send({ conversationId, body: text });
      setText("");
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Message not sent. Your text is kept; try again.");
    } finally {
      setBusy(false);
    }
  };
  const change = (status: "open" | "resolved" | "escalated") => setStatus({ conversationId, status }).catch(() => toast.error("Could not update"));

  return (
    <div className="flex h-[70dvh] flex-col rounded-2xl border bg-card">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b p-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{c.subject}</p>
          <p className="text-xs text-muted-foreground">
            {isStaff ? `From ${data.studentName}` : data.assigneeName ? `With ${data.assigneeName}` : "Waiting for a lecturer to pick this up"} · {c.status}
          </p>
        </div>
        {isStaff && (
          <div className="flex gap-1">
            {c.status === "resolved" ? (
              <Button size="sm" variant="secondary" onClick={() => change("open")}><RotateCcw className="size-3" /> Reopen</Button>
            ) : (
              <Button size="sm" variant="secondary" onClick={() => change("resolved")}><CheckCheck className="size-3" /> Resolve</Button>
            )}
            {c.status !== "escalated" && <Button size="sm" variant="ghost" onClick={() => change("escalated")}><ArrowUpRight className="size-3" /> Escalate</Button>}
          </div>
        )}
      </div>
      <div className="flex-1 space-y-3 overflow-y-auto p-3">
        {messages.map((m) => {
          const mine = m.fromStaff !== data.viewerIsStudent;
          return (
            <div key={m._id} className={cn("flex", mine ? "justify-end" : "justify-start")}>
              <div className={cn("max-w-[85%] rounded-2xl px-3 py-2 text-sm", mine ? "bg-primary text-primary-foreground" : "bg-muted")}>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className="mt-1 text-[11px] opacity-80">{fmtDateTime(m.sentAt)}</p>
              </div>
            </div>
          );
        })}
        {data.viewerIsStudent && lastMine && !lastMine.fromStaff && c.staffLastReadAt && c.staffLastReadAt >= lastMine.sentAt && (
          <p className="text-right text-[11px] text-muted-foreground">Seen by a lecturer</p>
        )}
        <div ref={end} />
      </div>
      <form className="flex items-end gap-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); if (text.trim()) void submit(); }}>
        <Textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" className="resize-none" />
        <Button type="submit" size="icon" aria-label="Send" disabled={busy || !text.trim()}><Send className="size-4" /></Button>
      </form>
    </div>
  );
}
