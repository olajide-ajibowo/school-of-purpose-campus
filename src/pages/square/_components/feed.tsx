import { useState } from "react";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Ban, Flag, Heart, MessageCircle, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { MessagesSquare } from "lucide-react";

const GLASS = "rounded-2xl border border-foreground/10 bg-card/60 p-5 shadow-[0_8px_24px_-10px_rgb(0_0_0/0.2)] backdrop-blur-xl";

function fail(e: unknown) {
  toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong");
}

function Comments({ postId }: { postId: Id<"squarePosts"> }) {
  const comments = useQuery(api.square.posts.comments, { postId });
  const add = useMutation(api.square.posts.addComment);
  const del = useMutation(api.square.posts.removeComment);
  const [text, setText] = useState("");
  const send = async () => {
    try { await add({ postId, body: text }); setText(""); } catch (e) { fail(e); }
  };
  return (
    <div className="mt-3 space-y-2 border-t border-foreground/10 pt-3">
      {comments === undefined ? <Skeleton className="h-8" /> : comments.map((c) => (
        <div key={c._id} className="flex items-start justify-between gap-2 text-sm">
          <p><span className="font-semibold">{c.authorName}</span> {c.body}</p>
          {c.mine && <button aria-label="Delete comment" onClick={() => del({ commentId: c._id })}><Trash2 className="size-3.5" /></button>}
        </div>
      ))}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void send(); }}>
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Add a comment" maxLength={1000} />
        <Button type="submit" disabled={!text.trim()}>Reply</Button>
      </form>
    </div>
  );
}

export default function Feed() {
  const { results, status, loadMore } = usePaginatedQuery(api.square.posts.feed, {}, { initialNumItems: 10 });
  const create = useMutation(api.square.posts.create);
  const like = useMutation(api.square.posts.toggleLike);
  const remove = useMutation(api.square.posts.remove);
  const report = useMutation(api.square.posts.report);
  const block = useMutation(api.square.posts.toggleBlock);
  const [text, setText] = useState("");
  const [open, setOpen] = useState<Id<"squarePosts"> | null>(null);

  const post = async () => {
    try { await create({ body: text }); setText(""); } catch (e) { fail(e); }
  };
  const doReport = async (postId: Id<"squarePosts">) => {
    const reason = window.prompt("What is wrong with this post?");
    if (!reason) return;
    try { await report({ postId, reason }); toast.success("Reported. A lecturer will review it."); } catch (e) { fail(e); }
  };

  return (
    <div className="space-y-4">
      <div className={GLASS}>
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Share something with the community" maxLength={1000} />
        <Button className="mt-2" onClick={post} disabled={!text.trim()}>Post</Button>
      </div>
      {status === "LoadingFirstPage" ? <Skeleton className="h-32" /> : results.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><MessagesSquare /></EmptyMedia>
            <EmptyTitle>No posts yet</EmptyTitle>
            <EmptyDescription>Be the first to say something.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : results.map((p) => (
        <div key={p._id} className={GLASS}>
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold">{p.authorName}</p>
              <p className="text-xs text-muted-foreground">{new Date(p._creationTime).toLocaleString()}</p>
            </div>
            {!p.mine && (
              <div className="flex gap-1">
                <Button size="icon" variant="ghost" aria-label="Report" onClick={() => doReport(p._id)}><Flag className="size-4" /></Button>
                <Button size="icon" variant="ghost" aria-label={p.blocked ? "Unblock" : "Block"} onClick={() => block({ userId: p.authorId })}><Ban className="size-4" /></Button>
              </div>
            )}
            {p.mine && <Button size="icon" variant="ghost" aria-label="Delete" onClick={() => remove({ postId: p._id })}><Trash2 className="size-4" /></Button>}
          </div>
          <p className="mt-2 whitespace-pre-wrap text-sm">{p.blocked ? "You blocked this person. Tap the block icon to undo." : p.body}</p>
          {!p.blocked && (
            <div className="mt-3 flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => like({ postId: p._id })}>
                <Heart className={p.liked ? "size-4 fill-primary text-primary" : "size-4"} /> {p.likeCount}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setOpen(open === p._id ? null : p._id)}>
                <MessageCircle className="size-4" /> {p.commentCount}
              </Button>
            </div>
          )}
          {open === p._id && <Comments postId={p._id} />}
        </div>
      ))}
      {status === "CanLoadMore" && <Button variant="secondary" onClick={() => loadMore(10)}>Load more</Button>}
    </div>
  );
}
