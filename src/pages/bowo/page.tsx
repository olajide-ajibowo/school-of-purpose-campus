import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Library, MessageSquareText, ShieldOff, UserRound, Trash2, WifiOff } from "lucide-react";
import { toast } from "sonner";
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog.tsx";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import RequireAuth from "@/components/require-auth.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useOnlineStatus } from "@/hooks/use-online-status.ts";
import BowoHome from "./_components/bowo-home.tsx";
import BowoComingSoon from "./_components/coming-soon.tsx";
import BowoConsentGate from "./_components/consent-gate.tsx";
import type { OutgoingAttachment } from "./_components/composer.tsx";
import Conversation from "./_components/conversation.tsx";
import { timeAgo } from "../square/_lib/people.tsx";

function Bowo() {
  const online = useOnlineStatus();
  const list = useQuery(api.bowo.conversations.list, {});
  const start = useMutation(api.bowo.conversations.start);
  const removeAll = useMutation(api.bowo.conversations.removeAll);
  const [activeId, setActiveId] = useState<Id<"bowoConversations"> | null>(null);
  const [busy, setBusy] = useState(false);
  // A question carried in from the home page or a lesson (?q=...) starts a conversation straight away.
  const [params, setParams] = useSearchParams();
  const asked = useRef(false);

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

  useEffect(() => {
    const q = params.get("q")?.trim();
    if (!q || asked.current || !online) return;
    asked.current = true;
    setParams({}, { replace: true });
    void begin(q.slice(0, 2000));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params, online]);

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
      <div className="grid gap-3 sm:grid-cols-2">
        {[
          { to: "/bowo/profile", icon: UserRound, title: "My Discovery Profile", text: "What BOWO has helped you notice about yourself, saved in one place." },
          { to: "/bowo/teachings", icon: Library, title: "Explore the Teachings", text: "The books and teachings BOWO draws from, to read for yourself." },
        ].map(({ to, icon: Icon, title, text }) => (
          <Link key={to} to={to} className="group flex items-start gap-4 rounded-3xl border bg-card p-5 shadow-sm transition-[transform,box-shadow] hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-secondary text-secondary-foreground"><Icon className="size-5" aria-hidden="true" /></span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1 font-serif text-lg font-semibold">{title} <ArrowRight className="size-4 opacity-0 transition-opacity group-hover:opacity-70" aria-hidden="true" /></span>
              <span className="block text-sm text-muted-foreground">{text}</span>
            </span>
          </Link>
        ))}
      </div>
      {list && list.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-serif text-2xl font-semibold">Your conversations</h2>
            <Button variant="ghost" size="sm" onClick={clearAll}><Trash2 className="size-4" /> Delete all</Button>
          </div>
          <ul className="divide-y overflow-hidden rounded-3xl border bg-card">
            {list.map((c) => (
              <li key={c._id}>
                <button type="button" onClick={() => setActiveId(c._id)} className="flex w-full cursor-pointer items-center gap-3 p-4 text-left transition-colors hover:bg-muted/60">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><MessageSquareText className="size-4" aria-hidden="true" /></span>
                  <span className="min-w-0 flex-1 truncate font-medium">{c.title}</span>
                  <span className="shrink-0 text-xs text-muted-foreground">{timeAgo(new Date(c.updatedAt).getTime())}</span>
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

function BowoGate() {
  const status = useQuery(api.bowo.availability.status, {});
  if (status === undefined) return null;
  if (!status.ready) return <BowoComingSoon />;
  return <BowoConsentGate><Bowo /></BowoConsentGate>;
}

export default function BowoPage() {
  return <RequireAuth><BowoGate /></RequireAuth>;
}
