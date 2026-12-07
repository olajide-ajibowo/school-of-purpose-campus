import { useQuery } from "convex/react";
import { useSearchParams } from "react-router-dom";
import { Flag, Mail, MessagesSquare, type LucideIcon } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import RequireAuth from "@/components/require-auth.tsx";
import { cn } from "@/lib/utils.ts";
import Feed from "./_components/feed.tsx";
import Messages from "./_components/messages.tsx";
import Tribes from "./_components/tribes.tsx";
import RoomsStrip from "./_components/rooms-strip.tsx";
import { Avatar } from "./_lib/people.tsx";

type TabId = "feed" | "tribes" | "messages";
const TABS: { id: TabId; label: string; icon: LucideIcon }[] = [
  { id: "feed", label: "Community", icon: MessagesSquare },
  { id: "tribes", label: "Tribes", icon: Flag },
  { id: "messages", label: "Messages", icon: Mail },
];

function Square() {
  const unread = useQuery(api.square.messages.unreadCount, {});
  const people = useQuery(api.square.messages.people, {});
  const [params, setParams] = useSearchParams();
  const raw = params.get("tab");
  const tab: TabId = raw === "tribes" || raw === "messages" ? raw : "feed";
  const faces = (people ?? []).slice(0, 7);

  return (
    <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-2">
          <h1 className="font-serif text-4xl font-semibold tracking-tight sm:text-5xl">Purpose Square</h1>
          <p className="max-w-md text-muted-foreground">Where the campus gathers to share wins, pray for one another and build with people on the same journey.</p>
        </div>
        {faces.length > 0 && (
          <div className="flex items-center gap-3">
            <div className="flex -space-x-2">{faces.map((p) => <Avatar key={p._id} name={p.name} size="sm" />)}</div>
            <span className="text-sm text-muted-foreground">{people && people.length + 1} on campus</span>
          </div>
        )}
      </header>

      <RoomsStrip />

      <nav aria-label="Square sections" className="grid grid-cols-3 gap-1 rounded-2xl border bg-card p-1 shadow-sm sm:inline-grid sm:w-auto">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = id === tab;
          return (
            <button
              key={id}
              type="button"
              aria-current={active ? "page" : undefined}
              onClick={() => setParams(id === "feed" ? {} : { tab: id }, { replace: true })}
              className={cn(
                "relative flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors outline-none focus-visible:ring-2 focus-visible:ring-ring",
                active ? "bg-primary text-primary-foreground shadow" : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <Icon className="size-4" aria-hidden="true" />
              {label}
              {id === "messages" && !!unread && (
                <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-[11px] font-bold text-accent-foreground" aria-label={`${unread} unread`}>{unread}</span>
              )}
            </button>
          );
        })}
      </nav>

      {tab === "feed" && <Feed />}
      {tab === "tribes" && <Tribes />}
      {tab === "messages" && <Messages />}
    </div>
  );
}

export default function SquarePage() {
  return <RequireAuth><Square /></RequireAuth>;
}
