import { useState } from "react";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";

export default function NewConversation({ onDone }: { onDone: (id: string) => void }) {
  const start = useMutation(api.chat.threads.start);
  const [subject, setSubject] = useState("");
  const [body, setBody] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      onDone(await start({ subject, body }));
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not send. Try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="space-y-3 rounded-2xl border bg-card p-5" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <h2 className="text-xl font-semibold">New message to a lecturer</h2>
      <Input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder="Subject" maxLength={120} />
      <Textarea rows={6} value={body} onChange={(e) => setBody(e.target.value)} placeholder="What would you like to ask?" />
      <Button type="submit" disabled={busy || !subject.trim() || !body.trim()}>{busy ? "Sending..." : "Send"}</Button>
    </form>
  );
}
