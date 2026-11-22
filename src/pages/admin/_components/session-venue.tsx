import { useState } from "react";
import { useMutation } from "convex/react";
import { Link2, MonitorPlay } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { meetingProvider } from "@/convex/live/meetingLink.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { useAction } from "@/hooks/use-action.ts";

// Shows where a scheduled class happens and lets staff switch it, e.g. when LiveKit minutes run out.
export default function SessionVenue({ session }: { session: Doc<"sessions"> }) {
  const save = useMutation(api.live.sessions.setMeetingLink);
  const [editing, setEditing] = useState(false);
  const [link, setLink] = useState(session.meetingUrl ?? "");
  const { run, pending } = useAction((meetingUrl: string) => save({ sessionId: session._id, meetingUrl }), "Class updated");

  if (editing) {
    return (
      <form
        className="flex flex-col gap-2 sm:flex-row"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run(link)) setEditing(false);
        }}
      >
        <Input type="url" inputMode="url" aria-label="Meeting link" placeholder="https://meet.google.com/abc-defg-hij" value={link} onChange={(e) => setLink(e.target.value)} />
        <div className="flex gap-2">
          <Button type="submit" size="sm" disabled={pending || !link.trim()}>Save link</Button>
          <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
        </div>
      </form>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
      {session.meetingUrl ? (
        <>
          <span className="inline-flex items-center gap-1"><Link2 className="size-3.5 text-primary" /> On {meetingProvider(session.meetingUrl)}</span>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setEditing(true)}>Change link</Button>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" disabled={pending} onClick={() => void run("")}>Use in-app classroom</Button>
        </>
      ) : (
        <>
          <span className="inline-flex items-center gap-1"><MonitorPlay className="size-3.5 text-primary" /> In-app classroom</span>
          <Button size="sm" variant="ghost" className="h-7 px-2 text-xs" onClick={() => setEditing(true)}>Use a meeting link instead</Button>
        </>
      )}
    </div>
  );
}
