import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { Check, Send } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";

export default function QuestionsPanel({ sessionId, isStaff }: { sessionId: Id<"sessions">; isStaff: boolean }) {
  const list = useQuery(api.live.classroom.questions, { sessionId });
  const ask = useMutation(api.live.classroom.askQuestion);
  const mark = useMutation(api.live.classroom.setAnswered);
  const [text, setText] = useState("");
  const { run, pending } = useAction(() => ask({ sessionId, text }));

  const submit = async () => {
    if (!text.trim()) return;
    if (await run()) setText("");
  };

  return (
    <div className="flex h-full flex-col">
      <div className="flex-1 space-y-2 overflow-y-auto p-3">
        {list === undefined ? (
          Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full bg-white/10" />)
        ) : list.length === 0 ? (
          <p className="px-2 py-8 text-center text-sm text-white/60">No questions yet. Ask anything about today's class.</p>
        ) : (
          list.map((q) => (
            <div key={q._id} className={cn("rounded-xl p-3 text-sm", q.answered ? "bg-white/5 text-white/50" : "bg-white/10")}>
              <div className="mb-1 flex items-center justify-between gap-2 text-xs text-white/60">
                <span className="truncate font-medium">{q.mine ? "You" : q.author}</span>
                {q.answered && <span className="flex items-center gap-1 text-emerald-300"><Check className="size-3" /> Answered</span>}
              </div>
              <p className="whitespace-pre-wrap break-words">{q.text}</p>
              {isStaff && (
                <button type="button" onClick={() => void mark({ questionId: q._id, answered: !q.answered })} className="mt-2 cursor-pointer text-xs font-medium text-emerald-300 hover:underline">
                  {q.answered ? "Mark as not answered" : "Mark as answered"}
                </button>
              )}
            </div>
          ))
        )}
      </div>
      <div className="flex items-end gap-2 border-t border-white/10 p-3">
        <Textarea
          rows={1}
          value={text}
          maxLength={500}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); void submit(); } }}
          placeholder="Type a question..."
          aria-label="Your question"
          className="max-h-28 min-h-10 resize-none border-white/15 bg-white/5 text-white placeholder:text-white/40"
        />
        <Button size="icon" className="size-10 shrink-0 rounded-full" disabled={pending || !text.trim()} onClick={() => void submit()} aria-label="Send question">
          <Send className="size-4" />
        </Button>
      </div>
    </div>
  );
}
