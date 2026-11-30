import { useEffect, useRef } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { AlertTriangle, ArrowLeft, Info, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import BowoOrb from "./bowo-orb.tsx";
import Composer, { type OutgoingAttachment } from "./composer.tsx";
import MessageAttachments from "./message-attachments.tsx";
import NextSteps from "./next-steps.tsx";
import SaveDialog from "./save-dialog.tsx";

const errorText = (e: unknown) => (e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong. Please try again.");
const MISTAKES = "BOWO AI can make mistakes. Please cross-check with the books, your lecturers and the Bible.";

export default function Conversation({ id, onBack, onDeleted }: { id: Id<"bowoConversations">; onBack: () => void; onDeleted: () => void }) {
  const data = useQuery(api.bowo.conversations.get, { conversationId: id });
  const send = useMutation(api.bowo.conversations.send);
  const retry = useMutation(api.bowo.conversations.retry);
  const remove = useMutation(api.bowo.conversations.remove);
  const bottom = useRef<HTMLDivElement>(null);
  const count = data?.messages.length ?? 0;

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [count, data?.conversation.pending]);

  if (data === undefined) return <Skeleton className="h-96 w-full rounded-3xl" />;
  if (data === null) {
    return (
      <div className="space-y-3 rounded-3xl border bg-card p-6 text-center">
        <p>This conversation could not be found.</p>
        <Button onClick={onBack}>Back to BOWO AI</Button>
      </div>
    );
  }
  const { conversation, messages } = data;
  const failed = !conversation.pending && !!conversation.lastError;
  const myWords = messages.filter((m) => m.role === "user").map((m) => m.content).join("\n\n");
  const lastAi = [...messages].reverse().find((m) => m.role === "assistant");
  const showEnd = !conversation.pending && !!lastAi && messages[messages.length - 1]?._id === lastAi._id;

  const submit = async (t: string, attachments: OutgoingAttachment[]) => {
    try {
      await send({ conversationId: id, text: t, attachments });
      return true;
    } catch (e) {
      toast.error(errorText(e));
      return false;
    }
  };

  const del = async () => {
    if (!window.confirm("Delete this conversation? This cannot be undone.")) return;
    await remove({ conversationId: id });
    toast.success("Conversation deleted");
    onDeleted();
  };

  return (
    // On phones the chat fills the space between the top bar and the bottom menu, so nothing is cut off.
    <section className="fixed inset-x-0 top-16 bottom-[calc(4rem+env(safe-area-inset-bottom))] z-20 flex flex-col bg-background md:static md:z-auto md:h-[calc(100dvh-9rem)] md:overflow-hidden md:rounded-3xl md:border md:shadow-sm">
      <header className="brand-surface flex items-center justify-between gap-2 border-b bg-gradient-to-r from-primary to-chart-1 px-3 py-2.5 text-primary-foreground">
        <div className="flex min-w-0 items-center gap-2">
          <Button size="icon" variant="ghost" className="text-primary-foreground hover:bg-white/15 hover:text-primary-foreground" onClick={onBack} aria-label="Back"><ArrowLeft className="size-4" /></Button>
          <BowoOrb size="sm" thinking={conversation.pending} />
          <div className="min-w-0">
            <p className="truncate font-serif font-semibold leading-tight">BOWO AI</p>
            <p className="truncate text-xs text-primary-foreground/80">{conversation.pending ? "Thinking..." : "Here with you"}</p>
          </div>
        </div>
        <Button size="icon" variant="ghost" className="text-primary-foreground hover:bg-white/15 hover:text-primary-foreground" onClick={del} aria-label="Delete conversation"><Trash2 className="size-4" /></Button>
      </header>

      <div className="flex-1 space-y-4 overflow-y-auto overscroll-contain px-3 py-4 sm:px-5" aria-live="polite">
        {messages.map((m) => (
          <div key={m._id} className={cn("flex gap-2", m.role === "user" ? "justify-end" : "justify-start")}>
            {m.role === "assistant" && <BowoOrb size="sm" />}
            <div className={cn("min-w-0 max-w-[85%] space-y-2", m.role === "user" && "text-right")}>
              {m.attachments && m.attachments.length > 0 && <MessageAttachments items={m.attachments} mine={m.role === "user"} />}
              {m.content && (
                <div className={cn("inline-block whitespace-pre-wrap break-words rounded-2xl px-4 py-2.5 text-left text-[15px] leading-relaxed", m.role === "user" ? "rounded-br-md bg-primary text-primary-foreground" : "rounded-tl-md bg-muted")}>
                  {m.content}
                </div>
              )}
              {m.content && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-muted-foreground">
                  <SaveDialog text={m.content} origin={m.role === "user" ? "user" : "ai"} conversationId={id} />
                </div>
              )}
              {m.role === "assistant" && m.next && <NextSteps highlight={m.next} myWords={myWords} compact />}
            </div>
          </div>
        ))}
        {conversation.pending && (
          <div className="flex items-center gap-2" role="status" aria-label="BOWO AI is thinking">
            <BowoOrb size="sm" thinking />
            <div className="flex gap-1 rounded-2xl rounded-tl-md bg-muted px-4 py-3">
              {[0, 1, 2].map((i) => <span key={i} className="size-2 animate-bounce rounded-full bg-primary/60" style={{ animationDelay: `${i * 150}ms` }} />)}
            </div>
          </div>
        )}
        {failed && (
          <div className="flex items-start gap-3 rounded-2xl border border-destructive/30 bg-destructive/5 p-3 text-sm">
            <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
            <div className="space-y-2">
              <p>{conversation.lastError}</p>
              <Button size="sm" onClick={() => retry({ conversationId: id }).catch((e) => toast.error(errorText(e)))}>Try again</Button>
            </div>
          </div>
        )}
        {showEnd && (
          <div className="mx-auto max-w-md space-y-3 rounded-2xl border border-dashed bg-card p-4 text-center">
            <p className="flex items-start justify-center gap-2 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" /> {MISTAKES}</p>
            <p className="text-sm font-medium">Where would you like to go next?</p>
            <div className="flex justify-center"><NextSteps highlight={lastAi?.next} myWords={myWords} compact /></div>
          </div>
        )}
        <div ref={bottom} />
      </div>

      <footer className="border-t bg-card px-3 pt-2 pb-2">
        <Composer onSend={submit} disabled={conversation.pending} placeholder="Message BOWO AI..." />
        <p className="pt-1.5 text-center text-[11px] leading-tight text-muted-foreground">{MISTAKES}</p>
      </footer>
    </section>
  );
}
