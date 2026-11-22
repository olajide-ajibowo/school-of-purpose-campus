import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, MessagesSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import RequireAuth from "@/components/require-auth.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { PENNANT, initials, tribeStyle } from "../_lib/tribe-style.ts";

const GLASS = "rounded-2xl border border-foreground/10 bg-card/60 p-5 shadow-[0_8px_24px_-10px_rgb(0_0_0/0.2)] backdrop-blur-xl";

function fail(e: unknown) {
  toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong");
}

function Feed({ tribeId, color }: { tribeId: Id<"tribes">; color: string }) {
  const { results, status, loadMore } = usePaginatedQuery(api.square.tribes.feed, { tribeId }, { initialNumItems: 15 });
  const post = useMutation(api.square.tribes.post);
  const remove = useMutation(api.square.tribes.removePost);
  const [text, setText] = useState("");
  return (
    <div className="space-y-3">
      <div className={GLASS}>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Share a win, a question or an idea with your tribe" maxLength={1000} />
        <Button className="mt-2" style={{ backgroundColor: color }} disabled={!text.trim()} onClick={() => void post({ tribeId, body: text }).then(() => setText("")).catch(fail)}>Post</Button>
      </div>
      {status === "LoadingFirstPage" ? <Skeleton className="h-24" /> : results.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessagesSquare /></EmptyMedia>
            <EmptyTitle>No posts yet</EmptyTitle>
            <EmptyDescription>Start the conversation in your tribe.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : results.map((p) => (
        <div key={p._id} className={GLASS}>
          <div className="flex items-start justify-between gap-2">
            <div className="flex min-w-0 items-center gap-3">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-semibold text-white" style={{ backgroundColor: color }}>{initials(p.authorName)}</span>
              <div className="min-w-0">
                <p className="text-sm font-semibold">{p.authorName}</p>
                <p className="text-xs text-muted-foreground">{new Date(p._creationTime).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>
              </div>
            </div>
            {p.canDelete && <Button size="icon" variant="ghost" aria-label="Delete post" onClick={() => void remove({ postId: p._id }).catch(fail)}><Trash2 className="size-4" /></Button>}
          </div>
          <p className="mt-2 whitespace-pre-wrap">{p.body}</p>
        </div>
      ))}
      {status === "CanLoadMore" && <Button variant="secondary" onClick={() => loadMore(15)}>Load more</Button>}
    </div>
  );
}

function Tribe() {
  const { tribeId } = useParams();
  const id = tribeId as Id<"tribes">;
  const t = useQuery(api.square.tribes.detail, { tribeId: id });
  const join = useMutation(api.square.tribes.join);
  const leave = useMutation(api.square.tribes.leave);
  if (t === undefined) return <div className="mx-auto max-w-3xl px-4 py-8"><Skeleton className="h-60" /></div>;
  if (t === null) return <div className="mx-auto max-w-3xl px-4 py-8"><p>This tribe is not available.</p></div>;
  const { color, icon: Icon } = tribeStyle(t.sphere);
  const shown = t.members.slice(0, 12);
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <Link to="/square?tab=tribes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All tribes</Link>
      <header className="relative overflow-hidden rounded-3xl text-white" style={{ background: `linear-gradient(135deg, ${color}, color-mix(in oklab, ${color} 50%, #1e1b4b))` }}>
        <Icon className="pointer-events-none absolute -bottom-8 -right-6 size-56 opacity-10" aria-hidden="true" />
        <div className="relative flex flex-col gap-5 p-6 sm:flex-row sm:items-end sm:p-8">
          <span className="flex h-24 w-[4.5rem] shrink-0 items-start justify-center bg-white/20 pt-3 shadow-lg" style={{ clipPath: PENNANT }}>
            <Icon className="size-8" aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1 space-y-2">
            <p className="text-sm text-white/80">{t.sphere}</p>
            <h1 className="font-serif text-3xl font-semibold leading-tight sm:text-4xl">{t.name}</h1>
            <p className="max-w-prose text-white/85">{t.description}</p>
          </div>
        </div>
        <div className="relative flex flex-wrap items-center gap-3 border-t border-white/15 bg-black/10 px-6 py-3 sm:px-8">
          <div className="flex -space-x-2" aria-label={`${t.memberCount} members`}>
            {shown.map((m) => (
              <span key={m.userId} title={m.name} className="flex size-8 items-center justify-center rounded-full border-2 text-xs font-semibold" style={{ borderColor: color, backgroundColor: "rgb(255 255 255 / 0.9)", color }}>{initials(m.name)}</span>
            ))}
          </div>
          <span className="mr-auto text-sm text-white/85">{t.memberCount} {t.memberCount === 1 ? "member" : "members"}</span>
          {t.isMember
            ? <Button variant="ghost" size="sm" className="text-white hover:bg-white/15 hover:text-white" onClick={() => void leave({ tribeId: id }).catch(fail)}>Leave tribe</Button>
            : <Button variant="secondary" onClick={() => void join({ tribeId: id, via: "manual" }).then(() => toast.success("Welcome to the tribe")).catch(fail)}>Join tribe</Button>}
        </div>
      </header>
      {t.canPost ? <Feed tribeId={id} color={color} /> : <p className="text-sm text-muted-foreground">Join this tribe to read and share posts with its members.</p>}
    </div>
  );
}

export default function TribePage() {
  return <RequireAuth><Tribe /></RequireAuth>;
}
