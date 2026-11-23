import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useQuery } from "convex/react";
import { ArrowLeft, MessageSquarePlus, MessagesSquare } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";
import ThreadView from "./_components/thread-view.tsx";
import NewConversation from "./_components/new-conversation.tsx";
import { fmtDateTime } from "@/lib/dates.ts";

type Status = "open" | "escalated" | "resolved";
type Row = { _id: Id<"conversations">; subject: string; lastPreview: string; lastMessageAt: string; unread: number; who?: string; status: Status };

function List({ rows, selected, onPick }: { rows: Row[]; selected: string | null; onPick: (id: string) => void }) {
  if (rows.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><MessagesSquare /></EmptyMedia>
          <EmptyTitle>No conversations</EmptyTitle>
          <EmptyDescription>Nothing here yet.</EmptyDescription>
        </EmptyHeader>
      </Empty>
    );
  }
  return (
    <ul className="divide-y rounded-2xl border bg-card">
      {rows.map((r) => (
        <li key={r._id}>
          <button type="button" onClick={() => onPick(r._id)} className={cn("flex w-full cursor-pointer flex-col gap-0.5 p-3 text-left hover:bg-muted/50", selected === r._id && "bg-muted")}>
            <span className="flex items-center justify-between gap-2">
              <span className="truncate font-medium">{r.subject}</span>
              {r.unread > 0 && <span className="rounded-full bg-accent px-1.5 text-xs font-bold text-accent-foreground">{r.unread}</span>}
            </span>
            {r.who && <span className="text-xs text-muted-foreground">{r.who}</span>}
            <span className="truncate text-sm text-muted-foreground">{r.lastPreview}</span>
            <span className="text-xs text-muted-foreground">{fmtDateTime(r.lastMessageAt)}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}

function StudentList({ selected, onPick }: { selected: string | null; onPick: (id: string) => void }) {
  const rows = useQuery(api.chat.threads.myThreads, {});
  if (rows === undefined) return <Skeleton className="h-40 w-full" />;
  return <List selected={selected} onPick={onPick} rows={rows.map((c) => ({ _id: c._id, subject: c.subject, lastPreview: c.lastPreview, lastMessageAt: c.lastMessageAt, unread: c.studentUnread, status: c.status }))} />;
}

function StaffList({ selected, onPick }: { selected: string | null; onPick: (id: string) => void }) {
  const [status, setStatus] = useState<Status>("open");
  const [search, setSearch] = useState("");
  const rows = useQuery(api.chat.threads.staffThreads, { status, search });
  return (
    <div className="space-y-3">
      <Tabs value={status} onValueChange={(v) => setStatus(v as Status)}>
        <TabsList className="w-full">
          <TabsTrigger value="open">Open</TabsTrigger>
          <TabsTrigger value="escalated">Escalated</TabsTrigger>
          <TabsTrigger value="resolved">Resolved</TabsTrigger>
        </TabsList>
      </Tabs>
      <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search conversations" />
      {rows === undefined ? <Skeleton className="h-40 w-full" /> : (
        <List selected={selected} onPick={onPick} rows={rows.map((c) => ({ _id: c._id, subject: c.subject, lastPreview: c.lastPreview, lastMessageAt: c.lastMessageAt, unread: c.staffUnread, who: c.studentName, status: c.status }))} />
      )}
    </div>
  );
}

export default function MessagesPage() {
  const { isStaff } = useViewer();
  const availability = useQuery(api.chat.threads.availability, {});
  const [params, setParams] = useSearchParams();
  const selected = params.get("c");
  const [composing, setComposing] = useState(params.get("new") === "1");
  const pick = (id: string) => { setComposing(false); setParams({ c: id }); };

  const showThread = selected && !composing;
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-3xl font-semibold">{isStaff ? "Student questions" : "Ask a lecturer"}</h1>
          <p className="text-muted-foreground">{isStaff ? "Answer student questions and resolve or escalate them." : "Ask a question about your studies. A lecturer will reply here."}</p>
        </div>
        {!isStaff && availability?.hasLecturer && <Button onClick={() => { setParams({}); setComposing(true); }}><MessageSquarePlus className="size-4" /> New message</Button>}
      </div>

      {!isStaff && availability && !availability.hasLecturer && (
        <div className="rounded-2xl border bg-muted/50 p-4 text-sm">
          No lecturer has been assigned yet, so chat is not open. Please <Link className="text-primary underline" to="/contact">contact the School</Link> instead and we will reply by email.
        </div>
      )}

      <div className="grid gap-4 md:grid-cols-[20rem_1fr]">
        <div className={cn(showThread || composing ? "hidden md:block" : "block")}>
          {isStaff ? <StaffList selected={selected} onPick={pick} /> : <StudentList selected={selected} onPick={pick} />}
        </div>
        <div className={cn(showThread || composing ? "block" : "hidden md:block")}>
          {(showThread || composing) && (
            <Button variant="ghost" size="sm" className="mb-2 md:hidden" onClick={() => { setComposing(false); setParams({}); }}><ArrowLeft className="size-4" /> All conversations</Button>
          )}
          {composing ? (
            <NewConversation onDone={(id) => { setComposing(false); setParams({ c: id }); }} />
          ) : showThread ? (
            <ThreadView conversationId={selected as Id<"conversations">} />
          ) : (
            <div className="hidden rounded-2xl border border-dashed p-10 text-center text-muted-foreground md:block">Select a conversation</div>
          )}
        </div>
      </div>
    </div>
  );
}
