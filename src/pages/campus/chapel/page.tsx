import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, ArrowRight, BookOpenText, Check, Eye, Flame, Headphones, Lock, Pencil, Plus, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";

type Kind = "devotional" | "prayer" | "teaching" | "bible";
const KINDS: { value: Kind; label: string; icon?: typeof Headphones }[] = [
  { value: "bible", label: "Audio Bible Study", icon: Headphones },
  { value: "devotional", label: "Devotionals" },
  { value: "prayer", label: "Prayer points" },
  { value: "teaching", label: "Teachings" },
];
// Bible Study episodes are published by the audio workflow, not typed in here.
const POSTABLE = KINDS.filter((k) => k.value !== "bible");
// Books in Bible order, so episodes play in sequence.
const BOOK_ORDER = ["Genesis","Exodus","Leviticus","Numbers","Deuteronomy","Joshua","Judges","Ruth","1 Samuel","2 Samuel","1 Kings","2 Kings","1 Chronicles","2 Chronicles","Ezra","Nehemiah","Esther","Job","Psalms","Proverbs","Ecclesiastes","Song of Solomon","Isaiah","Jeremiah","Lamentations","Ezekiel","Daniel","Hosea","Joel","Amos","Obadiah","Jonah","Micah","Nahum","Habakkuk","Zephaniah","Haggai","Zechariah","Malachi","Matthew","Mark","Luke","John","Acts","Romans","1 Corinthians","2 Corinthians","Galatians","Ephesians","Philippians","Colossians","1 Thessalonians","2 Thessalonians","1 Timothy","2 Timothy","Titus","Philemon","Hebrews","James","1 Peter","2 Peter","1 John","2 John","3 John","Jude","Revelation"];
const bookRank = (b?: string) => { const i = BOOK_ORDER.indexOf(b ?? ""); return i < 0 ? 999 : i; };

// Bible Study audio sits on the school's own web hosting (the "bible-audio" branch), not in the
// backend's file storage, which is small on the free plan. File names look like genesis-01.mp3.
function audioSrc(d: { kind?: Kind; book?: string; seq?: number; audioUrl: string | null }): string | null {
  if (d.kind === "bible" && d.book && d.seq) return `/bible-audio/${d.book.toLowerCase().replace(/ /g, "-")}-${String(d.seq).padStart(2, "0")}.mp3`;
  return d.audioUrl;
}

function errorMessage(e: unknown): string {
  return e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong";
}

type Editing = { _id: Id<"devotions">; title: string; scripture: string; body: string; kind?: Kind };

function NewDevotion({ onDone, editing }: { onDone: () => void; editing?: Editing }) {
  const create = useMutation(api.campus.chapel.create);
  const update = useMutation(api.campus.chapel.update);
  const [title, setTitle] = useState(editing?.title ?? "");
  const [scripture, setScripture] = useState(editing?.scripture ?? "");
  const [body, setBody] = useState(editing?.body ?? "");
  const [kind, setKind] = useState<Exclude<Kind, "bible">>(editing && editing.kind && editing.kind !== "bible" ? editing.kind : "devotional");
  const submit = async () => {
    if (!title.trim() || !scripture.trim() || !body.trim()) return toast.error("Fill in the title, scripture and message");
    try {
      const fields = { title: title.trim(), scripture: scripture.trim(), body: body.trim(), kind };
      if (editing) await update({ devotionId: editing._id, ...fields });
      else await create(fields);
      setTitle(""); setScripture(""); setBody("");
      toast.success(editing ? "Changes saved" : "Posted to the Chapel");
      onDone();
    } catch (e) {
      toast.error(errorMessage(e));
    }
  };
  return (
    <div className="space-y-2 rounded-3xl border bg-card p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-lg font-semibold">{editing ? "Edit this post" : "Post to the Chapel"}</h2>
        <Button size="icon" variant="ghost" aria-label="Close" onClick={onDone}><X className="size-4" /></Button>
      </div>
      <Select value={kind} onValueChange={(k) => setKind(k as Exclude<Kind, "bible">)}>
        <SelectTrigger aria-label="Post type"><SelectValue /></SelectTrigger>
        <SelectContent>{POSTABLE.map((k) => <SelectItem key={k.value} value={k.value}>{k.label.replace(/s$/, "")}</SelectItem>)}</SelectContent>
      </Select>
      <Input placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} aria-label="Title" />
      <Input placeholder="Scripture, e.g. Psalm 23:1-3" value={scripture} onChange={(e) => setScripture(e.target.value)} aria-label="Scripture" />
      <Textarea placeholder="The message" value={body} onChange={(e) => setBody(e.target.value)} className="min-h-32" aria-label="Message" />
      <Button onClick={submit}>{editing ? "Save changes" : "Post"}</Button>
    </div>
  );
}

// Read count, edit and remove, for admins and Chapel Leaders. Bible Study episodes only show the count.
function ManageBar({ post, onEdit }: { post: Editing; onEdit: () => void }) {
  const count = useQuery(api.campus.chapel.readCount, { devotionId: post._id });
  const remove = useMutation(api.campus.chapel.remove);
  const [confirming, setConfirming] = useState(false);
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-dashed bg-muted/40 px-4 py-3 text-sm">
      <span className="inline-flex items-center gap-1.5 text-muted-foreground"><Eye className="size-4" />{count === undefined ? "…" : `${count} ${count === 1 ? "student has" : "students have"} read this`}</span>
      {post.kind !== "bible" && (
        <span className="ml-auto flex flex-wrap gap-2">
          <Button size="sm" variant="ghost" onClick={onEdit}><Pencil className="size-4" /> Edit</Button>
          {confirming ? (
            <>
              <Button size="sm" variant="destructive" onClick={() => void remove({ devotionId: post._id }).then(() => toast.success("Post removed")).catch((e) => toast.error(errorMessage(e)))}>Yes, remove it</Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>Keep it</Button>
            </>
          ) : (
            <Button size="sm" variant="ghost" onClick={() => setConfirming(true)}><Trash2 className="size-4" /> Remove</Button>
          )}
        </span>
      )}
    </div>
  );
}

function Journal({ devotionId, initial }: { devotionId: Id<"devotions">; initial: string }) {
  const save = useMutation(api.campus.devotion.saveNote);
  const [note, setNote] = useState(initial);
  const dirty = note !== initial;
  return (
    <div className="rounded-2xl border border-border bg-card p-5 text-foreground shadow-sm ">
      <p className="flex items-center gap-1.5 font-serif text-lg font-semibold"><Lock className="size-4 text-primary" aria-hidden="true" /> My reflection</p>
      <p className="text-xs text-muted-foreground">Only you can see this.</p>
      <Textarea
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="What is God saying to you through this? What will you do about it?"
        maxLength={3000}
        aria-label="My private reflection"
        className="mt-3 min-h-36 resize-y border-0 bg-transparent p-0 font-serif text-[17px] leading-8 shadow-none focus-visible:ring-0"
        style={{ backgroundImage: "repeating-linear-gradient(to bottom, transparent 0 31px, color-mix(in oklab, var(--primary) 14%, transparent) 31px 32px)", backgroundAttachment: "local" }}
      />
      <Button size="sm" className="mt-2 rounded-full" disabled={!dirty} onClick={() => void save({ devotionId, note }).then(() => toast.success("Reflection saved")).catch((e) => toast.error(errorMessage(e)))}>
        Save reflection
      </Button>
    </div>
  );
}

export default function ChapelPage() {
  const notes = useQuery(api.campus.devotion.myNotes, {});
  const devotions = useQuery(api.campus.chapel.list, {});
  const markRead = useMutation(api.campus.chapel.markRead);
  const { canEditChapel } = useViewer();
  const [tab, setTab] = useState<Kind>("bible");
  const [editing, setEditing] = useState<Editing | null>(null);
  const [openId, setOpenId] = useState<Id<"devotions"> | null>(null);
  const [posting, setPosting] = useState(false);

  const shown = (devotions?.filter((d) => (d.kind ?? "devotional") === tab) ?? []).sort((a, b) =>
    tab === "bible" ? bookRank(a.book) - bookRank(b.book) || (a.seq ?? 0) - (b.seq ?? 0) : 0,
  );
  const [book, setBook] = useState<string | null>(null);
  const books = tab === "bible" ? [...new Set(shown.map((d) => d.book ?? ""))].filter(Boolean) : [];
  const activeBook = book && books.includes(book) ? book : books[0];
  const listed = tab === "bible" ? shown.filter((d) => d.book === activeBook) : shown;
  const current = listed.find((d) => d._id === openId) ?? listed[0];
  const currentAudio = current ? audioSrc(current) : null;
  const others = listed.filter((d) => d._id !== current?._id);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link to="/campus" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Campus</Link>
        {canEditChapel && !posting && !editing && <Button size="sm" variant="secondary" className="ml-auto rounded-full" onClick={() => setPosting(true)}><Plus className="size-4" /> Post to the Chapel</Button>}
      </div>
      {posting && <NewDevotion onDone={() => setPosting(false)} />}
      {editing && <NewDevotion key={editing._id} editing={editing} onDone={() => setEditing(null)} />}

      <Link
        to="/campus/chapel/study/John/3/16"
        className="group relative block overflow-hidden rounded-3xl border border-amber-200/70 bg-[linear-gradient(135deg,#fdf8ec,#f6ead0)] p-6 text-stone-900 shadow-sm transition-shadow hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 sm:p-8 dark:border-amber-500/20 dark:bg-[linear-gradient(135deg,#2a2216,#1f1a12)] dark:text-amber-50"
      >
        <BookOpenText aria-hidden className="pointer-events-none absolute -right-6 -top-6 size-40 text-amber-700/10" />
        <div className="relative grid gap-6 md:grid-cols-[1fr_1.1fr] md:items-center">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-amber-700/10 px-3 py-1 text-xs font-medium text-amber-800 dark:text-amber-300"><BookOpenText className="size-3.5" />Read and study</p>
            <h2 className="mt-3 font-serif text-3xl font-semibold leading-tight">The Study Bible</h2>
            <p className="mt-2 text-stone-600 dark:text-amber-50/70">Open any book, chapter and verse. See what it means for your purpose, where else it appears, and what 20 classic commentators said about it.</p>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-sidebar px-5 py-3 text-sm font-medium text-sidebar-foreground">Open the Study Bible<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
          </div>
          <div className="rounded-2xl bg-white/70 p-5 shadow-sm ring-1 ring-amber-900/5 dark:bg-black/20">
            <p className="font-serif text-sm font-semibold text-amber-800 dark:text-amber-300">John 3:16</p>
            <p className="mt-1 font-serif text-lg leading-snug">For God so loved the world, that he gave his only begotten Son…</p>
            <div className="mt-4 flex flex-wrap gap-1.5 text-xs">
              {["Purpose Lens", "6 cross-references", "20 commentaries"].map((c) => (
                <span key={c} className="rounded-full border border-amber-900/10 bg-amber-50 px-2.5 py-1 text-amber-900 dark:border-amber-200/10 dark:bg-amber-200/10 dark:text-amber-100">{c}</span>
              ))}
            </div>
          </div>
        </div>
      </Link>

      <div className="flex items-center gap-3 pt-2">
        <Headphones className="size-5 text-primary" aria-hidden />
        <h2 className="font-serif text-xl font-semibold">Listen, pray and reflect</h2>
      </div>

      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Chapel sections">
        {KINDS.map((k) => (
          <button
            key={k.value}
            type="button"
            role="tab"
            aria-selected={tab === k.value}
            onClick={() => { setTab(k.value); setOpenId(null); }}
            className={cn("cursor-pointer rounded-full px-4 py-2 text-sm font-medium transition-colors", tab === k.value ? "bg-sidebar text-sidebar-foreground" : "text-muted-foreground hover:bg-muted")}
          >
            <span className="inline-flex items-center gap-1.5">{k.icon && <k.icon className="size-4" />}{k.label}</span>
          </button>
        ))}
      </div>

      {books.length > 1 && (
        <div className="flex flex-wrap gap-2" aria-label="Books">
          {books.map((b) => (
            <button key={b} type="button" onClick={() => { setBook(b); setOpenId(null); }} className={cn("cursor-pointer rounded-full border px-3 py-1 text-sm", b === activeBook ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted")}>{b}</button>
          ))}
        </div>
      )}

      {devotions === undefined ? (
        <Skeleton className="h-96 w-full rounded-3xl" />
      ) : !current ? (
        <section className="rounded-3xl bg-[radial-gradient(ellipse_at_top,rgb(245_158_11/0.25),transparent_60%),linear-gradient(180deg,var(--sidebar),oklch(0.18 0.07 305))] px-6 py-16 text-center text-sidebar-foreground">
          <Flame className="mx-auto size-8 text-amber-300" aria-hidden="true" />
          <p className="mt-4 font-serif text-2xl">The Chapel is quiet</p>
          <p className="mt-1 text-sidebar-foreground/70">A new word will be shared here soon. Come back this evening.</p>
        </section>
      ) : (
        <>
          <article className="overflow-hidden rounded-3xl shadow-xl">
            <header className="relative bg-[radial-gradient(ellipse_at_50%_0%,rgb(245_158_11/0.35),transparent_55%),linear-gradient(180deg,oklch(0.34_0.11_305),oklch(0.2_0.08_305))] px-6 pb-12 pt-10 text-center text-white sm:px-12">
              <Flame className="mx-auto size-7 text-amber-300 drop-shadow-[0_0_12px_rgb(252_211_77/0.8)]" aria-hidden="true" />
              <p className="mt-3 text-sm text-white/75">{current.kind === "bible" ? `${current.book ?? ""} · Episode ${current.seq ?? ""}` : new Date(current.publishedAt).toLocaleDateString([], { weekday: "long", day: "numeric", month: "long" })}</p>
              <h1 className="mx-auto mt-2 max-w-2xl text-balance font-serif text-3xl font-semibold leading-tight sm:text-5xl">{current.title}</h1>
              <p className="mx-auto mt-5 max-w-xl font-serif text-lg italic text-amber-200 sm:text-xl">{current.scripture}</p>
            </header>
            <div className="bg-card px-6 py-8 sm:px-12">
              {currentAudio && (
                <div className="mx-auto mb-6 max-w-prose rounded-2xl border bg-muted/40 p-4">
                  <p className="mb-2 text-sm font-medium">Listen to this study</p>
                  <audio key={current._id} controls preload="none" src={currentAudio} className="w-full" />
                </div>
              )}
              <div className="mx-auto max-w-prose whitespace-pre-wrap font-serif text-[17px] leading-8 text-foreground/90">{current.body}</div>
              <div className="mx-auto mt-8 flex max-w-prose justify-center">
                {current.isRead ? (
                  <span className="inline-flex items-center gap-2 rounded-full bg-secondary px-4 py-2 text-sm font-medium text-secondary-foreground"><Check className="size-4" /> Amen. You've read this.</span>
                ) : (
                  <Button size="lg" className="rounded-full bg-sidebar text-sidebar-foreground hover:bg-sidebar/90" onClick={() => void markRead({ devotionId: current._id })}>Amen, I've read this</Button>
                )}
              </div>
            </div>
          </article>

          {canEditChapel && <ManageBar key={current._id} post={current} onEdit={() => { setPosting(false); setEditing(current); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}

          {notes !== undefined && <Journal key={`${current._id}-${notes[current._id] ?? ""}`} devotionId={current._id} initial={notes[current._id] ?? ""} />}

          {others.length > 0 && (
            <section aria-labelledby="earlier" className="space-y-2">
              <h2 id="earlier" className="font-serif text-xl font-semibold">{tab === "bible" ? "More episodes" : "Earlier"}</h2>
              <ul className="divide-y rounded-3xl border bg-card">
                {others.map((d) => (
                  <li key={d._id}>
                    <button type="button" onClick={() => { setOpenId(d._id); window.scrollTo({ top: 0, behavior: "smooth" }); }} className="flex w-full cursor-pointer items-center gap-4 px-5 py-4 text-left hover:bg-muted/60">
                      <span className="w-14 shrink-0 text-center">
                        <span className="block font-serif text-2xl font-semibold leading-none">{d.kind === "bible" ? d.seq : new Date(d.publishedAt).getDate()}</span>
                        <span className="text-xs text-muted-foreground">{d.kind === "bible" ? "Episode" : new Date(d.publishedAt).toLocaleDateString([], { month: "short" })}</span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-medium">{d.title}</span>
                        <span className="block truncate font-serif text-sm italic text-muted-foreground">{d.scripture}</span>
                      </span>
                      {d.isRead ? <Check className="size-4 shrink-0 text-chart-2" aria-label="Read" /> : <span className="size-2 shrink-0 rounded-full bg-accent" aria-label="Not read yet" />}
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}
