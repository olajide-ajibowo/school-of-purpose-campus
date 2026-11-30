import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Ban, Flag, Heart, MessageCircle, MoreHorizontal, Send, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu.tsx";
import { cn } from "@/lib/utils.ts";
import { useViewer } from "@/hooks/use-viewer.ts";
import { Avatar, STARTERS, splitStarter, timeAgo } from "../_lib/people.tsx";
import { tribeStyle } from "../_lib/tribe-style.ts";

function fail(e: unknown) {
  toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong");
}

function Comments({ postId }: { postId: Id<"squarePosts"> }) {
  const comments = useQuery(api.square.posts.comments, { postId });
  const add = useMutation(api.square.posts.addComment);
  const del = useMutation(api.square.posts.removeComment);
  const [text, setText] = useState("");
  return (
    <div className="space-y-3 border-t bg-muted/40 px-5 py-4">
      {comments === undefined ? <Skeleton className="h-8" /> : comments.map((c) => (
        <div key={c._id} className="flex items-start gap-2.5">
          <Avatar name={c.authorName} size="sm" />
          <div className="min-w-0 flex-1 rounded-2xl rounded-tl-sm bg-card px-3 py-2 text-sm shadow-sm">
            <div className="flex items-baseline justify-between gap-2">
              <span className="font-semibold">{c.authorName}</span>
              <span className="text-xs text-muted-foreground">{timeAgo(c._creationTime)}</span>
            </div>
            <p className="whitespace-pre-wrap">{c.body}</p>
          </div>
          {c.mine && <button type="button" className="mt-2 cursor-pointer text-muted-foreground hover:text-destructive" aria-label="Delete comment" onClick={() => void del({ commentId: c._id })}><Trash2 className="size-3.5" /></button>}
        </div>
      ))}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void add({ postId, body: text }).then(() => setText("")).catch(fail); }}>
        <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Write a reply" maxLength={1000} className="rounded-full bg-card" />
        <Button type="submit" size="icon" className="shrink-0 rounded-full" disabled={!text.trim()} aria-label="Send reply"><Send className="size-4" /></Button>
      </form>
    </div>
  );
}

function Composer() {
  const { viewer: user } = useViewer();
  const create = useMutation(api.square.posts.create);
  const [text, setText] = useState("");
  const [starter, setStarter] = useState<number | null>(null);
  const s = starter === null ? null : STARTERS[starter];
  const name = user?.displayName ?? user?.name ?? "You";
  const post = () => void create({ body: (s?.prefix ?? "") + text.trim() }).then(() => { setText(""); setStarter(null); toast.success("Posted to the Square"); }).catch(fail);
  return (
    <div className="rounded-3xl border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex gap-3">
        <Avatar name={name} />
        <div className="min-w-0 flex-1 space-y-3">
          {s && <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold text-white" style={{ backgroundColor: s.color }}>{s.tag}</span>}
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder={s?.placeholder ?? "What's on your heart today?"}
            maxLength={980}
            className="min-h-20 resize-none border-0 bg-transparent p-0 text-base shadow-none focus-visible:ring-0"
          />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
        {STARTERS.map((x, i) => (
          <button
            key={x.prefix}
            type="button"
            aria-pressed={starter === i}
            onClick={() => setStarter(starter === i ? null : i)}
            className={cn("cursor-pointer rounded-full border px-3 py-1 text-xs font-medium transition-colors", starter === i ? "text-white" : "hover:bg-muted")}
            style={starter === i ? { backgroundColor: x.color, borderColor: x.color } : { borderColor: `color-mix(in oklab, ${x.color} 40%, transparent)`, color: `color-mix(in oklab, ${x.color} 55%, var(--foreground))` }}
          >
            {x.label}
          </button>
        ))}
        <Button className="ml-auto rounded-full" onClick={post} disabled={!text.trim()}><Send className="size-4" /> Post</Button>
      </div>
    </div>
  );
}

function SideBar() {
  const tribes = useQuery(api.square.tribes.overview, {});
  const mine = tribes?.tribes.filter((t) => t.joined) ?? [];
  return (
    <aside className="space-y-4 lg:sticky lg:top-24">
      <div className="brand-surface overflow-hidden rounded-3xl bg-[linear-gradient(160deg,var(--sidebar),var(--primary))] p-5 text-white">
        <h2 className="font-serif text-xl font-semibold">Your tribes</h2>
        {mine.length === 0 ? (
          <p className="mt-1 text-sm text-white/75">You haven't joined a tribe yet. Find the people who share your Prophetic Blueprint.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {mine.map((t) => {
              const { color, icon: Icon } = tribeStyle(t.sphere);
              return (
                <li key={t._id}>
                  <Link to={`/square/tribes/${t._id}`} className="flex items-center gap-3 rounded-xl p-1.5 hover:bg-white/10">
                    <span className="flex size-8 items-center justify-center rounded-lg" style={{ backgroundColor: color }}><Icon className="size-4" aria-hidden="true" /></span>
                    <span className="text-sm font-medium">{t.name}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
        <Button asChild variant="secondary" size="sm" className="mt-4 rounded-full"><Link to="/square?tab=tribes">{mine.length ? "See all tribes" : "Find your tribe"}</Link></Button>
      </div>
      <div className="rounded-3xl border bg-card p-5 text-sm">
        <h2 className="font-serif text-lg font-semibold">Keep the Square kind</h2>
        <p className="mt-1 text-muted-foreground">Encourage more than you correct. Keep private matters private. Use "Report" on any post that crosses a line, and a lecturer will look at it.</p>
      </div>
    </aside>
  );
}

export default function Feed() {
  const { results, status, loadMore } = usePaginatedQuery(api.square.posts.feed, {}, { initialNumItems: 10 });
  const like = useMutation(api.square.posts.toggleLike);
  const remove = useMutation(api.square.posts.remove);
  const report = useMutation(api.square.posts.report);
  const block = useMutation(api.square.posts.toggleBlock);
  const [open, setOpen] = useState<Id<"squarePosts"> | null>(null);

  const doReport = async (postId: Id<"squarePosts">) => {
    const reason = window.prompt("What is wrong with this post?");
    if (!reason) return;
    try { await report({ postId, reason }); toast.success("Reported. A lecturer will review it."); } catch (e) { fail(e); }
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="min-w-0 space-y-4">
        <Composer />
        {status === "LoadingFirstPage" ? (
          <div className="space-y-4">{[0, 1].map((i) => <Skeleton key={i} className="h-40 rounded-3xl" />)}</div>
        ) : results.length === 0 ? (
          <div className="rounded-3xl border border-dashed p-10 text-center">
            <p className="font-serif text-2xl">The Square is quiet</p>
            <p className="mt-1 text-muted-foreground">Start it off: share a win, or ask the community to pray with you.</p>
          </div>
        ) : results.map((p) => {
          const { tag, color, text } = splitStarter(p.body);
          return (
            <article key={p._id} className="overflow-hidden rounded-3xl border bg-card shadow-sm">
              {tag && <div className="h-1" style={{ backgroundColor: color }} />}
              <div className="p-5">
                <div className="flex items-start gap-3">
                  <Avatar name={p.authorName} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold leading-tight">{p.authorName}</p>
                    <p className="text-xs text-muted-foreground">{timeAgo(p._creationTime)}</p>
                  </div>
                  {tag && <span className="rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ backgroundColor: `color-mix(in oklab, ${color} 14%, transparent)`, color }}>{tag}</span>}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button size="icon" variant="ghost" className="-mr-2 -mt-1 rounded-full" aria-label="Post options"><MoreHorizontal className="size-4" /></Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      {p.mine ? (
                        <DropdownMenuItem onClick={() => void remove({ postId: p._id })}><Trash2 className="size-4" /> Delete post</DropdownMenuItem>
                      ) : (
                        <>
                          <DropdownMenuItem onClick={() => void doReport(p._id)}><Flag className="size-4" /> Report</DropdownMenuItem>
                          <DropdownMenuItem onClick={() => void block({ userId: p.authorId })}><Ban className="size-4" /> {p.blocked ? "Unblock" : "Block"} {p.authorName}</DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
                <p className={cn("mt-3 whitespace-pre-wrap text-[15px] leading-relaxed", p.blocked && "italic text-muted-foreground")}>
                  {p.blocked ? "You blocked this person. Use the menu to unblock." : text}
                </p>
                {!p.blocked && (
                  <div className="mt-4 flex gap-1">
                    <Button size="sm" variant="ghost" className={cn("rounded-full", p.liked && "text-rose-600 hover:text-rose-600")} aria-pressed={p.liked} onClick={() => void like({ postId: p._id })}>
                      <Heart className={cn("size-4", p.liked && "fill-current")} /> {p.likeCount > 0 ? p.likeCount : "Amen"}
                    </Button>
                    <Button size="sm" variant="ghost" className="rounded-full" aria-expanded={open === p._id} onClick={() => setOpen(open === p._id ? null : p._id)}>
                      <MessageCircle className="size-4" /> {p.commentCount > 0 ? `${p.commentCount} ${p.commentCount === 1 ? "reply" : "replies"}` : "Reply"}
                    </Button>
                  </div>
                )}
              </div>
              {open === p._id && <Comments postId={p._id} />}
            </article>
          );
        })}
        {status === "CanLoadMore" && <Button variant="secondary" className="w-full rounded-full" onClick={() => loadMore(10)}>Show older posts</Button>}
      </div>
      <SideBar />
    </div>
  );
}
