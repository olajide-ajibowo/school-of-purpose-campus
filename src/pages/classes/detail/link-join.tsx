import { useState } from "react";
import { useMutation } from "convex/react";
import { Clock, ExternalLink } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { meetingProvider } from "@/convex/live/meetingLink.ts";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/hooks/use-action.ts";

type Props = { sessionId: Id<"sessions">; meetingUrl: string; isStaff: boolean; className?: string };

// Join card for classes held on an outside meeting link (Google Meet, Zoom, YouTube Live...).
export default function LinkJoin({ sessionId, meetingUrl, isStaff, className }: Props) {
  const recordJoin = useMutation(api.live.sessions.recordLinkJoin);
  const [joining, setJoining] = useState(false);
  const provider = meetingProvider(meetingUrl);

  const join = async () => {
    // Open the tab straight away so phone browsers do not block it as a pop-up.
    const tab = window.open("about:blank", "_blank");
    setJoining(true);
    try {
      const url = await recordJoin({ sessionId });
      if (tab) {
        tab.opener = null;
        tab.location.href = url;
      } else {
        window.location.href = url;
      }
    } catch (e) {
      tab?.close();
      toast.error(errorMessage(e));
    } finally {
      setJoining(false);
    }
  };

  return (
    <div className={className}>
      <p className="font-semibold">This class is on {provider}</p>
      <p className="text-sm text-muted-foreground">Tap below and {provider} opens in a new tab. Keep this page open to come back to the campus.</p>
      <Button size="lg" className="w-full" onClick={() => void join()} disabled={joining}>
        {joining ? <Spinner /> : <ExternalLink className="size-4" />} {isStaff ? `Open ${provider}` : `Join on ${provider}`}
      </Button>
      <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
        <Clock className="mt-0.5 size-3.5 shrink-0" />
        Your attendance is noted when you tap Join. Ask your questions in {provider}'s own chat during the class.
      </p>
    </div>
  );
}
