import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ArrowLeft, BookOpen, ChevronLeft, ChevronRight, Compass, Sparkles } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group.tsx";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion.tsx";
import { useIsMobile } from "@/hooks/use-mobile.ts";
import { type Catalogue, type Chapter, entryFor, loadCatalogue, loadChapter, parseRef, registerBooks, safeHtml } from "./_lib/data.ts";

type Tr = "bsb" | "kjv";

export default function ChapelStudyPage() {
  const params = useParams();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const [cat, setCat] = useState<Catalogue | null>(null);
  const [chapter, setChapter] = useState<Chapter | null>(null);
  const [failed, setFailed] = useState(false);
  const [tr, setTr] = useState<Tr>(() => (localStorage.getItem("chapel:tr") === "kjv" ? "kjv" : "bsb"));

  const osis = params.osis ?? "John";
  const chapterNo = Number(params.chapter ?? 1);
  const verse = params.verse ? Number(params.verse) : null;

  useEffect(() => { loadCatalogue().then((c) => { registerBooks(c.books); setCat(c); }).catch(() => setFailed(true)); }, []);
  useEffect(() => {
    setChapter(null);
    loadChapter(osis, chapterNo).then(setChapter).catch(() => setFailed(true));
  }, [osis, chapterNo]);
  useEffect(() => { try { localStorage.setItem("chapel:tr", tr); } catch { /* private mode */ } }, [tr]);

  const lens = useQuery(api.chapel.lens.forChapter, { osis, chapter: chapterNo });
  const lensByVerse = useMemo(() => new Map((lens?.notes ?? []).map((n) => [n.verse, n.body])), [lens]);
  const book = cat?.books.find((b) => b.osis === osis);
  const go = (o: string, c: number, v?: number | null) => navigate(`/campus/chapel/study/${o}/${c}${v ? `/${v}` : ""}`);

  const bookIndex = cat ? cat.books.findIndex((b) => b.osis === osis) : -1;
  const prev = cat && book ? (chapterNo > 1 ? [osis, chapterNo - 1] : bookIndex > 0 ? [cat.books[bookIndex - 1].osis, cat.books[bookIndex - 1].chapters] : null) : null;
  const next = cat && book ? (chapterNo < book.chapters ? [osis, chapterNo + 1] : bookIndex < cat.books.length - 1 ? [cat.books[bookIndex + 1].osis, 1] : null) : null;

  if (failed) {
    return <div className="mx-auto max-w-xl p-8 text-center"><p className="font-serif text-xl">The study library isn't available right now.</p><p className="mt-2 text-muted-foreground">Please refresh the page in a moment.</p></div>;
  }

  const study = chapter && verse ? (
    <VerseStudy key={`${osis}-${chapterNo}-${verse}`} cat={cat} chapter={chapter} verse={verse} tr={tr} lensNote={lensByVerse.get(verse) ?? ""} canEdit={!!lens?.canEdit} onGo={go} />
  ) : null;

  return (
    <div className="mx-auto max-w-6xl space-y-5 px-4 pb-28 pt-4 sm:px-6">
      <div className="flex items-center gap-3">
        <Link to="/campus/chapel" className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"><ArrowLeft className="size-4" /> Chapel</Link>
      </div>
      <header className="rounded-3xl bg-[radial-gradient(ellipse_at_50%_0%,rgb(245_158_11/0.3),transparent_55%),linear-gradient(180deg,oklch(0.34_0.11_305),oklch(0.2_0.08_305))] px-5 py-7 text-white sm:px-8">
        <p className="text-sm text-amber-200">Study the Bible</p>
        <h1 className="mt-1 font-serif text-3xl font-semibold sm:text-4xl">{book?.name ?? osis} {chapterNo}</h1>
        <p className="mt-1 text-sm text-white/70">Tap any verse for the Purpose Lens, cross-references and {cat ? cat.commentaries.length : "classic"} commentaries.</p>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          <Select value={osis} onValueChange={(o) => go(o, 1)}>
            <SelectTrigger className="w-44 border-white/20 bg-white/10 text-white" aria-label="Book"><SelectValue placeholder="Book" /></SelectTrigger>
            <SelectContent className="max-h-80">
              {cat?.books.map((b) => <SelectItem key={b.osis} value={b.osis}>{b.name}</SelectItem>)}
            </SelectContent>
          </Select>
          <Select value={String(chapterNo)} onValueChange={(c) => go(osis, Number(c))}>
            <SelectTrigger className="w-28 border-white/20 bg-white/10 text-white" aria-label="Chapter"><SelectValue /></SelectTrigger>
            <SelectContent className="max-h-80">
              {Array.from({ length: book?.chapters ?? 1 }, (_, i) => <SelectItem key={i} value={String(i + 1)}>Chapter {i + 1}</SelectItem>)}
            </SelectContent>
          </Select>
          <ToggleGroup type="single" value={tr} onValueChange={(v) => v && setTr(v as Tr)} className="rounded-lg bg-white/10 p-0.5">
            <ToggleGroupItem value="bsb" className="px-3 text-white data-[state=on]:bg-white data-[state=on]:text-foreground">BSB</ToggleGroupItem>
            <ToggleGroupItem value="kjv" className="px-3 text-white data-[state=on]:bg-white data-[state=on]:text-foreground">KJV</ToggleGroupItem>
          </ToggleGroup>
        </div>
      </header>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)]">
        <section aria-label={`${book?.name ?? osis} ${chapterNo}`} className="rounded-3xl border bg-card p-5 sm:p-7">
          {!chapter ? (
            <div className="space-y-3">{Array.from({ length: 10 }, (_, i) => <Skeleton key={i} className="h-5 w-full" />)}</div>
          ) : (
            <ol className="space-y-1 font-serif text-[17px] leading-8">
              {(chapter[tr] ?? chapter.kjv).map((text, i) => {
                const v = i + 1;
                const on = v === verse;
                return (
                  <li key={v}>
                    <button type="button" onClick={() => go(osis, chapterNo, v)} aria-current={on ? "true" : undefined}
                      className={`w-full cursor-pointer rounded-lg px-2 py-0.5 text-left transition-colors ${on ? "bg-amber-100 text-foreground dark:bg-amber-500/20" : "hover:bg-muted"}`}>
                      <sup className="mr-1 font-sans text-xs font-semibold text-primary">{v}</sup>
                      {text || chapter.kjv[i]}
                      {lensByVerse.has(v) && <span className="ml-1 inline-block size-2 rounded-full bg-emerald-500 align-middle" aria-label="Has a Purpose Lens note" />}
                    </button>
                  </li>
                );
              })}
            </ol>
          )}
          <div className="mt-6 flex justify-between">
            <Button variant="outline" disabled={!prev} onClick={() => prev && go(prev[0] as string, prev[1] as number)}><ChevronLeft className="size-4" /> Previous</Button>
            <Button variant="outline" disabled={!next} onClick={() => next && go(next[0] as string, next[1] as number)}>Next <ChevronRight className="size-4" /></Button>
          </div>
        </section>

        {!isMobile && (
          <aside className="lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:self-start lg:overflow-y-auto">
            {study ?? (
              <div className="rounded-3xl border border-dashed p-8 text-center text-muted-foreground">
                <BookOpen className="mx-auto size-8 text-primary" />
                <p className="mt-3 font-serif text-lg text-foreground">Choose a verse to study</p>
                <p className="mt-1 text-sm">Tap any verse to open its Purpose Lens, cross-references and commentaries.</p>
              </div>
            )}
          </aside>
        )}
      </div>

      {isMobile && (
        <Sheet open={!!verse} onOpenChange={(o) => !o && go(osis, chapterNo)}>
          <SheetContent side="bottom" className="max-h-[88vh] overflow-y-auto rounded-t-3xl p-0">
            <SheetHeader className="sr-only"><SheetTitle>{book?.name} {chapterNo}:{verse}</SheetTitle></SheetHeader>
            {study}
          </SheetContent>
        </Sheet>
      )}
    </div>
  );
}

function VerseStudy({ cat, chapter, verse, tr, lensNote, canEdit, onGo }: {
  cat: Catalogue | null; chapter: Chapter; verse: number; tr: Tr; lensNote: string; canEdit: boolean;
  onGo: (osis: string, chapter: number, verse?: number | null) => void;
}) {
  const ref = `${chapter.book} ${chapter.chapter}:${verse}`;
  const text = chapter[tr]?.[verse - 1] || chapter.kjv[verse - 1];
  const xrefs = (chapter.xref[String(verse)] ?? []).map((r) => ({ raw: r, at: parseRef(r) })).filter((x) => x.at);
  const commentaries = (cat?.commentaries ?? [])
    .map((c) => ({ info: c, entry: entryFor(chapter.c[c.id], verse), intro: chapter.c[c.id]?.find((e) => e.v === 0) }))
    .filter((c) => c.entry);
  const ask = `Explain ${ref} through the lens of purpose: "${text}"`;

  return (
    <div className="space-y-4 p-1 sm:p-0">
      <div className="rounded-3xl bg-[linear-gradient(180deg,oklch(0.3_0.1_305),oklch(0.22_0.08_305))] p-6 text-white">
        <p className="text-sm font-semibold text-amber-200">{ref}</p>
        <p className="mt-2 font-serif text-xl leading-8">{text}</p>
      </div>

      <LensCard key={lensNote} osis={chapter.osis} chapter={chapter.chapter} verse={verse} note={lensNote} canEdit={canEdit} />

      <Button asChild size="lg" className="w-full rounded-2xl">
        <Link to={`/bowo?q=${encodeURIComponent(ask)}`}><Sparkles className="size-4" /> Ask BOWO about this verse</Link>
      </Button>

      {xrefs.length > 0 && (
        <section className="rounded-3xl border bg-card p-5">
          <h2 className="font-serif text-lg font-semibold">Cross-references</h2>
          <div className="mt-3 flex flex-wrap gap-2">
            {xrefs.slice(0, 24).map((x) => (
              <button key={x.raw} type="button" onClick={() => onGo(x.at!.osis, x.at!.chapter, x.at!.verse)} className="cursor-pointer rounded-full bg-muted px-3 py-1 text-sm hover:bg-primary hover:text-primary-foreground">
                {cat?.books.find((b) => b.osis === x.at!.osis)?.name ?? x.at!.osis} {x.at!.chapter}:{x.at!.verse}
              </button>
            ))}
          </div>
        </section>
      )}

      <section className="rounded-3xl border bg-card p-5">
        <h2 className="font-serif text-lg font-semibold">Commentaries <span className="text-sm font-normal text-muted-foreground">({commentaries.length})</span></h2>
        {commentaries.length === 0 ? (
          <p className="mt-2 text-sm text-muted-foreground">No commentary covers this verse.</p>
        ) : (
          <Accordion type="multiple" defaultValue={[commentaries[0].info.id]} className="mt-1">
            {commentaries.map(({ info, entry, intro }) => (
              <AccordionItem key={info.id} value={info.id}>
                <AccordionTrigger className="text-left">
                  <span>
                    <span className="block font-medium">{info.name}</span>
                    <span className="block text-xs font-normal text-muted-foreground">{info.author}, {info.year}{entry!.v !== verse ? ` · on verses from ${chapter.chapter}:${entry!.v}` : ""}</span>
                  </span>
                </AccordionTrigger>
                <AccordionContent>
                  <Commentary html={entry!.h} onRef={(r) => { const at = parseRef(r); if (at) onGo(at.osis, at.chapter, at.verse); }} />
                  {intro && verse <= 3 && (
                    <details className="mt-3 text-sm"><summary className="cursor-pointer text-primary">Introduction to this chapter</summary><Commentary html={intro.h} onRef={() => undefined} /></details>
                  )}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        )}
        <p className="mt-4 text-xs text-muted-foreground">Classic commentaries in the public domain, from the CrossWire Bible Society library.</p>
      </section>
    </div>
  );
}

function Commentary({ html, onRef }: { html: string; onRef: (ref: string) => void }) {
  const safe = useMemo(() => safeHtml(html), [html]);
  return (
    <div
      className="max-w-prose text-[15px] leading-7 text-foreground/90 [&_a]:cursor-pointer [&_a]:font-medium [&_a]:text-primary [&_a]:underline-offset-2 hover:[&_a]:underline [&_h4]:mt-3 [&_h4]:font-semibold"
      onClick={(e) => { const a = (e.target as HTMLElement).closest("a[data-ref]"); if (a) onRef(a.getAttribute("data-ref") ?? ""); }}
      dangerouslySetInnerHTML={{ __html: safe }}
    />
  );
}

function LensCard({ osis, chapter, verse, note, canEdit }: { osis: string; chapter: number; verse: number; note: string; canEdit: boolean }) {
  const save = useMutation(api.chapel.lens.save);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(note);
  if (!note && !canEdit) return null;
  return (
    <section className="rounded-3xl border-2 border-emerald-500/40 bg-emerald-50 p-5 dark:bg-emerald-500/10">
      <h2 className="flex items-center gap-2 font-serif text-lg font-semibold text-emerald-900 dark:text-emerald-200"><Compass className="size-5" /> The Purpose Lens</h2>
      {editing ? (
        <div className="mt-3 space-y-2">
          <Textarea value={draft} onChange={(e) => setDraft(e.target.value)} rows={6} placeholder="What does this verse say about purpose, calling or assignment?" />
          <div className="flex gap-2">
            <Button size="sm" onClick={() => { void save({ osis, chapter, verse, body: draft }); setEditing(false); }}>Save note</Button>
            <Button size="sm" variant="ghost" onClick={() => { setDraft(note); setEditing(false); }}>Cancel</Button>
          </div>
        </div>
      ) : note ? (
        <>
          <p className="mt-2 whitespace-pre-wrap text-[15px] leading-7">{note}</p>
          <p className="mt-2 text-sm font-medium text-emerald-900 dark:text-emerald-200">Olajide Ajibowo</p>
          {canEdit && <Button size="sm" variant="link" className="px-0" onClick={() => setEditing(true)}>Edit note</Button>}
        </>
      ) : (
        <Button size="sm" variant="outline" className="mt-3" onClick={() => setEditing(true)}>Write a Purpose Lens note for this verse</Button>
      )}
    </section>
  );
}
