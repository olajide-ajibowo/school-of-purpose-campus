import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useMutation, usePaginatedQuery, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, Check, Crown, MessagesSquare, MoreHorizontal, Pencil, Pin, PinOff, Send, Target, Trash2, UsersRound } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import RequireAuth from "@/components/require-auth.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu.tsx";
import { cn } from "@/lib/utils.ts";
import { PENNANT, initials, tribeStyle } from "../_lib/tribe-style.ts";
import { timeAgo } from "../_lib/people.tsx";

const GOLD = "#f5c542";

function fail(e: unknown) {
  toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong");
}

// A member's initials in the tribe colour. Elders wear a gold ring.
function Face({ name, color, elder, size = "md" }: { name: string; color: string; elder?: boolean; size?: "sm" | "md" }) {
  return (
    <span
      title={elder ? `${name}, elder` : name}
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full font-semibold text-white", size === "sm" ? "size-8 text-xs" : "size-10 text-sm")}
      style={{ background: `linear-gradient(145deg, ${color}, color-mix(in oklab, ${color} 60%, black))`, boxShadow: elder ? `0 0 0 2px var(--background), 0 0 0 4px ${GOLD}` : "0 0 0 2px var(--background)" }}
    >
      {initials(name)}
    </span>
  );
}

function ElderTag() {
  return <span className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#5b4300]" style={{ backgroundColor: GOLD }}><Crown className="size-3" aria-hidden="true" /> Elder</span>;
}

function ChallengeCard({ tribeId, color, isMember, canLead }: { tribeId: Id<"tribes">; color: string; isMember: boolean; canLead: boolean }) {
  const week = useQuery(api.square.tribes.week, { tribeId });
  const complete = useMutation(api.square.tribes.completeChallenge);
  const setChallenge = useMutation(api.square.tribes.setChallenge);
  const [note, setNote] = useState("");
  const [writing, setWriting] = useState(false);
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState("");
  const [detail, setDetail] = useState("");
  if (week === undefined) return <Skeleton className="h-48 rounded-3xl" />;
  if (week === null) return null;
  const pct = week.memberCount ? Math.min(100, Math.round((week.doneCount / week.memberCount) * 100)) : 0;
  const ends = new Date(`${week.weekStart}T00:00:00`);
  ends.setDate(ends.getDate() + 6);

  return (
    <section className="overflow-hidden rounded-3xl border bg-card shadow-sm" style={{ borderColor: `color-mix(in oklab, ${color} 35%, transparent)` }}>
      <div className="flex items-center gap-2 px-5 pt-5 text-sm font-medium" style={{ color }}>
        <Target className="size-4" aria-hidden="true" /> This week's challenge
        <span className="ml-auto text-xs font-normal text-muted-foreground">Ends {ends.toLocaleDateString([], { weekday: "long" })}</span>
      </div>
      {editing ? (
        <form
          className="space-y-2 px-5 pb-5 pt-3"
          onSubmit={(e) => { e.preventDefault(); void setChallenge({ tribeId, title, detail }).then(() => { setEditing(false); toast.success("Challenge set for this week"); }).catch(fail); }}
        >
          <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Challenge, in a few words" maxLength={120} aria-label="Challenge title" />
          <Textarea value={detail} onChange={(e) => setDetail(e.target.value)} placeholder="What exactly should members do this week?" maxLength={600} aria-label="Challenge details" />
          <div className="flex gap-2">
            <Button type="submit" style={{ backgroundColor: color }} disabled={!title.trim()}>Set challenge</Button>
            <Button type="button" variant="ghost" onClick={() => setEditing(false)}>Cancel</Button>
          </div>
        </form>
      ) : (
        <div className="space-y-4 px-5 pb-5 pt-2">
          <div>
            <h2 className="font-serif text-2xl font-semibold leading-snug">{week.challenge.title}</h2>
            <p className="mt-1 text-muted-foreground">{week.challenge.detail}</p>
            {week.challenge.setByName && <p className="mt-1 text-xs text-muted-foreground">Set by {week.challenge.setByName}</p>}
          </div>
          <div>
            <div className="h-2.5 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} aria-label="Members who completed the challenge">
              <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${color}, ${GOLD})` }} />
            </div>
            <p className="mt-1.5 text-sm text-muted-foreground">{week.doneCount} of {week.memberCount} {week.memberCount === 1 ? "member has" : "members have"} done it</p>
          </div>
          {week.recent.length > 0 && (
            <ul className="space-y-1.5">
              {week.recent.slice(0, 3).map((r, i) => (
                <li key={i} className="flex items-start gap-2 text-sm">
                  <Check className="mt-0.5 size-4 shrink-0" style={{ color }} aria-hidden="true" />
                  <span><span className="font-medium">{r.name}</span>{r.note ? <span className="text-muted-foreground">: {r.note.length > 110 ? `${r.note.slice(0, 109)}…` : r.note}</span> : " did it"}</span>
                </li>
              ))}
            </ul>
          )}
          <div className="flex flex-wrap items-center gap-2">
            {isMember && (week.iDone ? (
              <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium text-white" style={{ backgroundColor: color }}><Check className="size-4" /> You've done it this week</span>
            ) : writing ? (
              <div className="w-full space-y-2">
                <Textarea value={note} onChange={(e) => setNote(e.target.value)} placeholder="How did it go? Your tribe will see this (optional)" maxLength={600} />
                <div className="flex gap-2">
                  <Button style={{ backgroundColor: color }} onClick={() => void complete({ tribeId, note }).then(() => { setWriting(false); toast.success("Well done. Your tribe can see it."); }).catch(fail)}>Mark as done</Button>
                  <Button variant="ghost" onClick={() => setWriting(false)}>Cancel</Button>
                </div>
              </div>
            ) : (
              <Button style={{ backgroundColor: color }} onClick={() => setWriting(true)}><Check className="size-4" /> I did it</Button>
            ))}
            {canLead && !writing && (
              <Button variant="ghost" size="sm" onClick={() => { setTitle(week.challenge.title); setDetail(week.challenge.detail); setEditing(true); }}><Pencil className="size-4" /> Set this week's challenge</Button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

function CircleCard({ tribeId, color }: { tribeId: Id<"tribes">; color: string }) {
  const circle = useQuery(api.square.tribes.myCircle, { tribeId });
  const checkIn = useMutation(api.square.tribes.checkIn);
  const [text, setText] = useState("");
  const [editing, setEditing] = useState(false);
  if (circle === undefined) return <Skeleton className="h-56 rounded-3xl" />;
  if (circle === null) return null;
  const me = circle.members.find((m) => m.me);
  const done = circle.members.filter((m) => m.checkIn).length;
  return (
    <section className="rounded-3xl border bg-card p-5 shadow-sm">
      <div className="flex items-center gap-2">
        <UsersRound className="size-4" style={{ color }} aria-hidden="true" />
        <h2 className="font-serif text-lg font-semibold">Your circle</h2>
        <span className="ml-auto text-xs text-muted-foreground">{done} of {circle.members.length} checked in</span>
      </div>
      <p className="mt-1 text-sm text-muted-foreground">A small group from this tribe who walk the week with you. Only your circle sees these check-ins.</p>
      <ul className="mt-4 space-y-3">
        {circle.members.map((m) => (
          <li key={m.userId} className="flex items-start gap-3">
            <span className="relative">
              <Face name={m.name} color={color} elder={m.elder} size="sm" />
              {m.checkIn && <span className="absolute -bottom-0.5 -right-0.5 flex size-4 items-center justify-center rounded-full bg-chart-2 text-white ring-2 ring-card"><Check className="size-2.5" /></span>}
            </span>
            <div className="min-w-0 text-sm">
              <p className="font-medium">{m.me ? "You" : m.name}</p>
              <p className={cn("whitespace-pre-wrap", m.checkIn ? "text-foreground/80" : "italic text-muted-foreground")}>{m.checkIn ?? "Not checked in yet"}</p>
            </div>
          </li>
        ))}
      </ul>
      {(!me?.checkIn || editing) ? (
        <form className="mt-4 space-y-2" onSubmit={(e) => { e.preventDefault(); void checkIn({ tribeId, body: text }).then(() => { setText(""); setEditing(false); toast.success("Checked in with your circle"); }).catch(fail); }}>
          <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="What did you do toward your assignment this week? Where do you need support?" maxLength={800} aria-label="Your weekly check-in" />
          <Button type="submit" size="sm" style={{ backgroundColor: color }} disabled={!text.trim()}><Send className="size-4" /> Check in</Button>
        </form>
      ) : (
        <Button variant="ghost" size="sm" className="mt-3" onClick={() => { setText(me.checkIn ?? ""); setEditing(true); }}><Pencil className="size-4" /> Update my check-in</Button>
      )}
    </section>
  );
}

type PostRow = { _id: Id<"tribePosts">; _creationTime: number; authorName: string; authorElder: boolean; body: string; pinned: boolean; canDelete: boolean; canPin: boolean };

function PostCard({ p, color }: { p: PostRow; color: string }) {
  const remove = useMutation(api.square.tribes.removePost);
  const setPinned = useMutation(api.square.tribes.setPinned);
  const done = p.body.startsWith("Challenge done: ");
  const [first, ...rest] = done ? p.body.split("\n") : [null, p.body];
  return (
    <article className="rounded-3xl border bg-card p-5 shadow-sm" style={p.pinned ? { borderColor: GOLD, boxShadow: `0 0 0 1px ${GOLD}` } : undefined}>
      <div className="flex items-start gap-3">
        <Face name={p.authorName} color={color} elder={p.authorElder} />
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-2 font-semibold leading-tight">{p.authorName} {p.authorElder && <ElderTag />}</p>
          <p className="text-xs text-muted-foreground">{p.pinned ? "Pinned by an elder" : timeAgo(p._creationTime)}</p>
        </div>
        {(p.canDelete || p.canPin) && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="icon" variant="ghost" className="-mr-2 -mt-1 rounded-full" aria-label="Post options"><MoreHorizontal className="size-4" /></Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {p.canPin && (
                <DropdownMenuItem onClick={() => void setPinned({ postId: p._id, pinned: !p.pinned }).catch(fail)}>
                  {p.pinned ? <><PinOff className="size-4" /> Unpin</> : <><Pin className="size-4" /> Pin to top</>}
                </DropdownMenuItem>
              )}
              {p.canDelete && <DropdownMenuItem onClick={() => void remove({ postId: p._id }).catch(fail)}><Trash2 className="size-4" /> Delete post</DropdownMenuItem>}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {done && first && (
        <p className="mt-3 inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold" style={{ backgroundColor: `color-mix(in oklab, ${color} 14%, transparent)`, color }}>
          <Target className="size-3.5" aria-hidden="true" /> {first.replace("Challenge done: ", "Completed: ")}
        </p>
      )}
      <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed">{rest.join("\n")}</p>
    </article>
  );
}

function Feed({ tribeId, color }: { tribeId: Id<"tribes">; color: string }) {
  const { results, status, loadMore } = usePaginatedQuery(api.square.tribes.feed, { tribeId }, { initialNumItems: 15 });
  const pinned = useQuery(api.square.tribes.pinned, { tribeId }) ?? [];
  const post = useMutation(api.square.tribes.post);
  const [text, setText] = useState("");
  const rest = results.filter((p) => !p.pinned);
  return (
    <div className="space-y-4">
      <div className="rounded-3xl border bg-card p-4 shadow-sm">
        <Textarea value={text} onChange={(e) => setText(e.target.value)} placeholder="Share a win, a question or an idea with your tribe" maxLength={1000} className="min-h-16 resize-none border-0 bg-transparent p-0 text-base shadow-none focus-visible:ring-0" />
        <div className="mt-2 flex justify-end border-t pt-3">
          <Button className="rounded-full" style={{ backgroundColor: color }} disabled={!text.trim()} onClick={() => void post({ tribeId, body: text }).then(() => setText("")).catch(fail)}><Send className="size-4" /> Post</Button>
        </div>
      </div>
      {pinned.map((p) => <PostCard key={p._id} p={p} color={color} />)}
      {status === "LoadingFirstPage" ? <Skeleton className="h-24 rounded-3xl" /> : rest.length === 0 && pinned.length === 0 ? (
        <div className="rounded-3xl border border-dashed p-8 text-center">
          <MessagesSquare className="mx-auto size-6 text-muted-foreground" aria-hidden="true" />
          <p className="mt-2 font-serif text-xl">No posts yet</p>
          <p className="text-sm text-muted-foreground">Start the conversation in your tribe.</p>
        </div>
      ) : rest.map((p) => <PostCard key={p._id} p={p} color={color} />)}
      {status === "CanLoadMore" && <Button variant="secondary" className="w-full rounded-full" onClick={() => loadMore(15)}>Show older posts</Button>}
    </div>
  );
}

function Tribe() {
  const { tribeId } = useParams();
  const id = tribeId as Id<"tribes">;
  const t = useQuery(api.square.tribes.detail, { tribeId: id });
  const join = useMutation(api.square.tribes.join);
  const leave = useMutation(api.square.tribes.leave);
  if (t === undefined) return <div className="mx-auto max-w-5xl px-4 py-8"><Skeleton className="h-60 rounded-3xl" /></div>;
  if (t === null) return <div className="mx-auto max-w-5xl px-4 py-8"><p>This tribe is not available.</p></div>;
  const { color, icon: Icon } = tribeStyle(t.sphere);
  const shown = t.members.slice(0, 12);
  const elders = t.members.filter((m) => m.elder);
  return (
    <div className="mx-auto max-w-5xl space-y-5 px-4 py-8">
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
              <span key={m.userId} title={m.elder ? `${m.name}, elder` : m.name} className="flex size-8 items-center justify-center rounded-full border-2 text-xs font-semibold" style={{ borderColor: m.elder ? GOLD : color, backgroundColor: "rgb(255 255 255 / 0.9)", color }}>{initials(m.name)}</span>
            ))}
          </div>
          <span className="mr-auto text-sm text-white/85">{t.memberCount} {t.memberCount === 1 ? "member" : "members"}</span>
          {t.isMember
            ? <Button variant="ghost" size="sm" className="text-white hover:bg-white/15 hover:text-white" onClick={() => void leave({ tribeId: id }).catch(fail)}>Leave tribe</Button>
            : <Button variant="secondary" onClick={() => void join({ tribeId: id, via: "manual" }).then(() => toast.success("Welcome to the tribe")).catch(fail)}>Join tribe</Button>}
        </div>
      </header>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-5">
          <ChallengeCard tribeId={id} color={color} isMember={t.isMember} canLead={t.canLead} />
          {t.canPost ? <Feed tribeId={id} color={color} /> : <p className="text-sm text-muted-foreground">Join this tribe to read and share posts with its members.</p>}
        </div>
        <aside className="space-y-5">
          {t.isMember && <CircleCard tribeId={id} color={color} />}
          <section className="rounded-3xl border bg-card p-5 shadow-sm">
            <h2 className="flex items-center gap-2 font-serif text-lg font-semibold"><Crown className="size-4" style={{ color: GOLD }} aria-hidden="true" /> Elders</h2>
            {elders.length === 0 ? (
              <p className="mt-1 text-sm text-muted-foreground">Elders shepherd the tribe: they set the weekly challenge, pin what matters and welcome new members. The school will appoint them soon.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {elders.map((e) => <li key={e.userId} className="flex items-center gap-3 text-sm font-medium"><Face name={e.name} color={color} elder size="sm" /> {e.name}</li>)}
              </ul>
            )}
            {t.isElder && <p className="mt-3 rounded-xl p-2 text-xs text-[#5b4300]" style={{ backgroundColor: `color-mix(in oklab, ${GOLD} 30%, transparent)` }}>You are an elder here. You can set the weekly challenge and pin posts.</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}

export default function TribePage() {
  return <RequireAuth><Tribe /></RequireAuth>;
}
