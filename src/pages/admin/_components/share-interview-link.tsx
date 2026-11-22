import { useState } from "react";
import { useMutation } from "convex/react";
import { format } from "date-fns";
import { Check, Send } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/hooks/use-action.ts";

type Props = {
  slotId: Id<"interviewSlots">;
  startsAt: string;
  studentName: string;
  // The link already shared with this student, or the one saved on the time.
  defaultLink: string;
  sharedAt: string | null;
};

// Sends the meeting link to the booked student's dashboard, notifications and email.
export default function ShareInterviewLink({ slotId, startsAt, studentName, defaultLink, sharedAt }: Props) {
  const share = useMutation(api.academics.interviews.shareLink);
  const [open, setOpen] = useState(false);
  const [link, setLink] = useState(defaultLink);
  const [busy, setBusy] = useState(false);

  const send = async () => {
    setBusy(true);
    try {
      await share({ slotId, link: link.trim() || undefined });
      toast.success(`Link sent to ${studentName}`);
      setOpen(false);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <Button
        size="sm"
        variant={sharedAt ? "ghost" : "secondary"}
        className="h-9 sm:h-8"
        onClick={() => {
          setLink(defaultLink);
          setOpen(true);
        }}
      >
        {sharedAt ? <Check className="size-4 text-chart-2" /> : <Send className="size-4" />}
        {sharedAt ? "Shared" : "Share link"}
      </Button>
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Share interview link</DialogTitle>
            <DialogDescription>
              {studentName} · {format(new Date(startsAt), "EEE d MMM, h:mm a")}. It appears on their dashboard and admission page, with a notification and an email.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Label htmlFor="interview-link">Meeting link</Label>
            <Input id="interview-link" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://meet.google.com/abc-defg-hij" />
            {sharedAt && <p className="text-xs text-muted-foreground">Last shared {format(new Date(sharedAt), "d MMM, h:mm a")}. Sending again updates it.</p>}
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setOpen(false)}>Cancel</Button>
            <Button onClick={() => void send()} disabled={busy || !link.trim()}>
              {busy ? <Spinner /> : <Send className="size-4" />} {sharedAt ? "Send again" : "Send to student"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
