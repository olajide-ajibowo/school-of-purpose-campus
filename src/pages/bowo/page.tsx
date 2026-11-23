import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Link } from "react-router-dom";
import { Library, MessageSquareText, ShieldOff, UserRound, Trash2, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog.tsx";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import RequireAuth from "@/components/require-auth.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useOnlineStatus } from "@/hooks/use-online-status.ts";
import BowoHome from "./_components/bowo-home.tsx";
import BowoConsentGate from "./_components/consent-gate.tsx";
import type { OutgoingAttachment } from "./_components/composer.tsx";
import Conversation from "./_components/conversation.tsx";
import { fmtDateTime } from "@/lib/dates.ts";

function Bowo() {
  const online = useOnlineStatus();
  const list = useQuery(api.bowo.conversations.list, {});
  const start = useMutation(api.bowo.conversations.start);
  const removeAll = useMutation(api.bowo.conversations.removeAll);
  const [activeId, setActiveId] = useState<Id<"bowoConversations"> | null>(null);
  const [busy, setBusy] = useState(false);

  const begin = async (text: string, attachments: OutgoingAttachment[] = []) => {
    setBusy(true);
    try {
      setActiveId(await start({ text, attachments }));
      return true;
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not start. Please try again.");
      return false;
    } finally {
      setBusy(false);
    }
  };

  const clearAll = async () => {
    if (!window.confirm("Delete all of your BOWO AI conversations? This cannot be undone.")) return;
    await removeAll({});
    toast.success("All conversations deleted");
  };

  if (activeId) return <Conversation id={activeId} onBack={() => setActiveId(null)} onDeleted={() => setActiveId(null)} />;

  return (
    <div className="space-y-6">
      {!online && (
        <p className="flex items-center gap-2 rounded-2xl border bg-muted p-3 text-sm"><WifiOff className="size-4" /> You are offline. BOWO AI needs a connection to reply.</p>
      )}
      <BowoHome busy={busy || !online} onStart={begin} />
      <div className="flex flex-wrap gap-2">
        <Button asChild variant="secondary"><Link to="/bowo/profile"><UserRound className="size-4" /> My Discovery Profile</Link></Button>
        <Button asChild variant="secondary"><Link to="/bowo/teachings"><Library className="size-4" /> Explore the Teachings</Link></Button>
      </div>
      {list && list.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xl font-semibold">Your conversations</h2>
            <Button variant="ghost" size="sm" onClick={clearAll}><Trash2 className="size-4" /> Delete all</Button>
          </div>
          <ul className="space-y-2">
            {list.map((c) => (
              <li key={c._id}>
                <button type="button" onClick={() => setActiveId(c._id)} className="flex w-full cursor-pointer items-center gap-3 rounded-2xl border bg-card p-3 text-left hover:bg-muted">
                  <MessageSquareText className="size-5 shrink-0 text-primary" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{c.title}</span>
                    <span className="text-xs text-muted-foreground">{fmtDateTime(c.updatedAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      <WithdrawConsent />
    </div>
  );
}

// Lets the student take back their BOWO AI consent; the consent screen then returns.
function WithdrawConsent() {
  const withdraw = useMutation(api.bowo.consent.withdraw);
  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button type="button" className="flex cursor-pointer items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground hover:underline">
          <ShieldOff className="size-3.5" /> Withdraw my BOWO AI consent
        </button>
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Withdraw consent?</AlertDialogTitle>
          <AlertDialogDescription>BOWO AI will stop until you agree again. Your past conversations stay until you delete them.</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>
          <AlertDialogAction onClick={() => void withdraw({ confirm: true }).then(() => toast.success("Consent withdrawn"))}>Withdraw</AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}

export default function BowoPage() {
  return <RequireAuth><BowoConsentGate><Bowo /></BowoConsentGate></RequireAuth>;
}
