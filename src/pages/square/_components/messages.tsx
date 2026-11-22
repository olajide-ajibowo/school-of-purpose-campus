import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { cn } from "@/lib/utils.ts";

function Conversation({ withId }: { withId: Id<"users"> }) {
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
  return (
    <div className="flex h-96 flex-col gap-2">
      <div className="flex-1 space-y-2 overflow-y-auto rounded-xl bg-muted/40 p-3">
        {msgs?.length === 0 && <p className="text-sm text-muted-foreground">No messages yet. Say hello.</p>}
        {msgs?.map((m) => (
          <div key={m._id} className={cn("max-w-[80%] rounded-2xl px-3 py-2 text-sm", m.mine ? "ml-auto bg-primary text-primary-foreground" : "bg-card")}>
            {m.body}
          </div>
        ))}
        <div ref={end} />
      </div>
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a message" maxLength={1000} />
        <Button type="submit" disabled={!text.trim()}>Send</Button>
      </form>
    </div>
  );
}

export default function Messages() {
  const people = useQuery(api.square.messages.people, {});
  const [withId, setWithId] = useState<Id<"users"> | null>(null);
  return (
    <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
      <div className="max-h-96 space-y-1 overflow-y-auto rounded-2xl border border-foreground/10 bg-card/60 p-2 backdrop-blur-xl">
        {people?.length === 0 && <p className="p-2 text-sm text-muted-foreground">No one else has joined yet.</p>}
        {people?.map((p) => (
          <button
            key={p._id}
            onClick={() => setWithId(p._id)}
            className={cn("w-full cursor-pointer truncate rounded-lg px-3 py-2 text-left text-sm hover:bg-muted", withId === p._id && "bg-muted font-semibold")}
          >
            {p.name}
          </button>
        ))}
      </div>
      {withId ? <Conversation withId={withId} /> : <p className="p-4 text-sm text-muted-foreground">Choose someone to message.</p>}
    </div>
  );
}
