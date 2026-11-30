import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, Search, Send } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { Avatar, personColor, timeAgo } from "../_lib/people.tsx";

function Conversation({ withId, name, onBack }: { withId: Id<"users">; name: string; onBack: () => void }) {
  const msgs = useQuery(api.square.messages.thread, { withId });
  const send = useMutation(api.square.messages.send);
  const markRead = useMutation(api.square.messages.markRead);
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const count = msgs?.length ?? 0;

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
    if (count > 0) void markRead({ withId });
  }, [count, withId, markRead]);

  const submit = async () => {
    try { await send({ toId: withId, body: text }); setText(""); } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not send");
    }
  };
  const color = personColor(name);
  return (
    <div className="flex h-[32rem] flex-col">
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <Button size="icon" variant="ghost" className="rounded-full md:hidden" aria-label="Back to people" onClick={onBack}><ArrowLeft className="size-4" /></Button>
        <Avatar name={name} />
        <p className="font-serif text-lg font-semibold">{name}</p>
      </div>
      <div className="flex-1 space-y-2 overflow-y-auto bg-[radial-gradient(circle_at_1px_1px,color-mix(in_oklab,var(--foreground)_8%,transparent)_1px,transparent_0)] bg-[length:18px_18px] p-4">
        {msgs === undefined && <Skeleton className="h-10 w-1/2" />}
        {msgs?.length === 0 && (
          <div className="mx-auto mt-10 max-w-xs text-center">
            <Avatar name={name} size="lg" />
            <p className="mt-3 text-muted-foreground">Start a conversation with {name.split(" ")[0]}. A kind word goes a long way.</p>
          </div>
        )}
        {msgs?.map((m) => (
          <div key={m._id} className={cn("flex", m.mine ? "justify-end" : "justify-start")}>
            <div
              className={cn("max-w-[78%] rounded-2xl px-3.5 py-2 text-[15px] shadow-sm", m.mine ? "rounded-br-sm text-white" : "rounded-bl-sm bg-card")}
              style={m.mine ? { background: "linear-gradient(145deg,var(--primary),var(--sidebar))" } : { borderLeft: `3px solid ${color}` }}
            >
              <p className="whitespace-pre-wrap">{m.body}</p>
              <p className={cn("mt-0.5 text-right text-[10px]", m.mine ? "text-white/60" : "text-muted-foreground")}>{timeAgo(m.at)}</p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <form className="flex gap-2 border-t p-3" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder={`Message ${name.split(" ")[0]}`} maxLength={1000} className="rounded-full" />
        <Button type="submit" size="icon" className="shrink-0 rounded-full" disabled={!text.trim()} aria-label="Send message"><Send className="size-4" /></Button>
      </form>
    </div>
  );
}

export default function Messages() {
  const people = useQuery(api.square.messages.people, {});
  const [withId, setWithId] = useState<Id<"users"> | null>(null);
  const [search, setSearch] = useState("");
  const term = search.trim().toLowerCase();
  const shown = (people ?? []).filter((p) => !term || p.name.toLowerCase().includes(term));
  const current = people?.find((p) => p._id === withId);

  return (
    <div className="grid overflow-hidden rounded-3xl border bg-card shadow-sm md:grid-cols-[18rem_1fr]">
      <div className={cn("flex h-[32rem] flex-col border-r", withId && "hidden md:flex")}>
        <div className="border-b p-3">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Find someone" aria-label="Find someone" className="rounded-full pl-9" />
          </div>
        </div>
        <div className="flex-1 overflow-y-auto p-2">
          {people === undefined && <Skeleton className="h-12" />}
          {people?.length === 0 && <p className="p-3 text-sm text-muted-foreground">No one else has joined yet.</p>}
          {shown.map((p) => (
            <button
              key={p._id}
              type="button"
              onClick={() => setWithId(p._id)}
              className={cn("flex w-full cursor-pointer items-center gap-3 rounded-2xl p-2.5 text-left hover:bg-muted", withId === p._id && "bg-muted")}
            >
              <Avatar name={p.name} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className={cn("truncate", p.unread ? "font-semibold" : "font-medium")}>{p.name}</span>
                  {p.last && <span className="shrink-0 text-[11px] text-muted-foreground">{timeAgo(p.last.at)}</span>}
                </span>
                <span className={cn("block truncate text-sm", p.unread ? "text-foreground" : "text-muted-foreground")}>
                  {p.last ? `${p.last.mine ? "You: " : ""}${p.last.body}` : "Say hello"}
                </span>
              </span>
              {p.unread > 0 && <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-accent-foreground">{p.unread}</span>}
            </button>
          ))}
        </div>
      </div>
      {withId && current ? (
        <Conversation key={withId} withId={withId} name={current.name} onBack={() => setWithId(null)} />
      ) : (
        <div className="brand-surface hidden h-[32rem] flex-col items-center justify-center gap-3 bg-[linear-gradient(160deg,var(--sidebar),var(--primary))] p-8 text-center text-white md:flex">
          <p className="font-serif text-3xl">Your conversations</p>
          <p className="max-w-xs text-white/75">Choose someone on the left to message them privately. Only the two of you can read it.</p>
        </div>
      )}
    </div>
  );
}
