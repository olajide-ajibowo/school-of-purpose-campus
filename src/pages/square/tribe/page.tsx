import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, MessagesSquare, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import RequireAuth from "@/components/require-auth.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";

const GLASS = "rounded-2xl border border-foreground/10 bg-card/60 p-5 shadow-[0_8px_24px_-10px_rgb(0_0_0/0.2)] backdrop-blur-xl";

function fail(e: unknown) {
  toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong");
}

function Feed({ tribeId }: { tribeId: Id<"tribes"> }) {
  const { results, status, loadMore } = usePaginatedQuery(api.square.tribes.feed, { tribeId }, { initialNumItems: 15 });
  const post = useMutation(api.square.tribes.post);
  const remove = useMutation(api.square.tribes.removePost);
  const [text, setText] = useState("");
  return (
    <div className="space-y-3">
      <div className={GLASS}>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Share a win, a question or an idea with your tribe" maxLength={1000} />
        <Button className="mt-2" disabled={!text.trim()} onClick={() => void post({ tribeId, body: text }).then(() => setText("")).catch(fail)}>Post</Button>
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
            <div className="min-w-0">
              <p className="text-sm font-semibold">{p.authorName}</p>
              <p className="text-xs text-muted-foreground">{new Date(p._creationTime).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}</p>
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
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-8">
      <Link to="/square?tab=tribes" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> All tribes</Link>
      <div className={GLASS}>
        <Badge variant="secondary">{t.sphere}</Badge>
        <h1 className="mt-2 text-3xl font-semibold">{t.name}</h1>
        <p className="text-muted-foreground">{t.description}</p>
        <p className="mt-1 text-sm text-muted-foreground">{t.memberCount} {t.memberCount === 1 ? "member" : "members"}</p>
        <div className="mt-3">
          {t.isMember
            ? <Button variant="ghost" size="sm" onClick={() => void leave({ tribeId: id }).catch(fail)}>Leave tribe</Button>
            : <Button onClick={() => void join({ tribeId: id, via: "manual" }).then(() => toast.success("Welcome to the tribe")).catch(fail)}>Join tribe</Button>}
        </div>
      </div>
      {t.members.length > 0 && (
        <div className={GLASS}>
          <p className="mb-2 font-semibold">Members</p>
          <div className="flex flex-wrap gap-2">{t.members.map((m) => <Badge key={m.userId} variant="outline">{m.name}</Badge>)}</div>
        </div>
      )}
      {t.canPost ? <Feed tribeId={id} /> : <p className="text-sm text-muted-foreground">Join this tribe to see and share posts.</p>}
    </div>
  );
}

export default function TribePage() {
  return <RequireAuth><Tribe /></RequireAuth>;
}
