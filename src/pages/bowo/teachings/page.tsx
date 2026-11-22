import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, BookOpen, GraduationCap, MessageCircle, NotebookPen } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import RequireAuth from "@/components/require-auth.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { BOOK_WORDS, PASSAGES, THEMES } from "../_lib/teachings.ts";
import BowoConsentGate from "../_components/consent-gate.tsx";

const errorText = (e: unknown) => (e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong. Please try again.");

function Teachings() {
  const navigate = useNavigate();
  const courses = useQuery(api.bowo.teachings.courses, {});
  const resources = useQuery(api.library.resources.list, { search: "", onlyBookmarked: false });
  const start = useMutation(api.bowo.conversations.start);
  const add = useMutation(api.bowo.profile.add);
  const [busy, setBusy] = useState<string | null>(null);

  const books = resources?.filter((r) => BOOK_WORDS.some((w) => r.title.toLowerCase().includes(w))) ?? [];

  const reflect = async (ref: string) => {
    setBusy(ref);
    try {
      await start({ text: `Help me reflect on ${ref}. Please keep the Bible text, its interpretation and my own application separate.` });
      navigate("/bowo");
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setBusy(null);
    }
  };

  const markStudied = async (ref: string) => {
    try {
      await add({ section: "bible", text: `I studied ${ref}.`, origin: "user", sensitive: false });
      toast.success("Added to your profile");
    } catch (e) {
      toast.error(errorText(e));
    }
  };

  return (
    <div className="space-y-8">
      <div className="space-y-1">
        <Button asChild variant="ghost" size="sm" className="-ml-3"><Link to="/bowo"><ArrowLeft className="size-4" /> BOWO AI</Link></Button>
        <h1 className="text-3xl font-semibold">Explore the Teachings</h1>
        <p className="max-w-2xl text-sm text-muted-foreground">Books, courses and Bible passages that sit near each part of the journey: Look Up, Look Within and Look Around. These are places to study, not conclusions about you.</p>
      </div>

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Books in the Library</h2>
        {resources === undefined ? <Skeleton className="h-20" /> : books.length === 0 ? (
          <p className="rounded-2xl border bg-muted/50 p-4 text-sm">None of the School's books are in the Library yet.</p>
        ) : (
          <ul className="grid gap-3 sm:grid-cols-2">
            {books.map((b) => (
              <li key={b._id} className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border bg-card p-3">
                <BookOpen className="size-5 shrink-0 text-primary" />
                <span className="min-w-0 flex-1 basis-40 text-sm font-medium">{b.title}</span>
                <Button asChild size="sm" variant="secondary"><Link to="/library">Open Library</Link></Button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-4">
        <h2 className="text-xl font-semibold">By theme</h2>
        {THEMES.map((t) => {
          const matched = courses?.filter((c) => t.courseWords.some((w) => c.title.toLowerCase().includes(w))) ?? [];
          return (
            <div key={t.stage} className="space-y-3 rounded-2xl border bg-card p-4">
              <h3 className="text-lg font-semibold">{t.label}</h3>
              {courses === undefined ? <Skeleton className="h-8" /> : matched.length > 0 && (
                <ul className="flex flex-wrap gap-2">
                  {matched.map((c) => (
                    <li key={c._id} className="max-w-full"><Button asChild size="sm" variant="secondary" className="h-auto max-w-full whitespace-normal py-1.5 text-left"><Link to={`/learn/${c._id}`}><GraduationCap className="size-4" /> {c.title}</Link></Button></li>
                  ))}
                </ul>
              )}
              <ul className="space-y-2">
                {PASSAGES.filter((p) => t.passages.includes(p.ref)).map((p) => (
                  <li key={p.ref} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/50 p-3 text-sm">
                    <span><span className="font-semibold">{p.ref}</span> - {p.theme}</span>
                    <span className="flex flex-wrap gap-1">
                      <Button size="sm" variant="ghost" disabled={busy === p.ref} onClick={() => reflect(p.ref)}><MessageCircle className="size-4" /> Reflect with BOWO AI</Button>
                      <Button size="sm" variant="ghost" onClick={() => markStudied(p.ref)}><NotebookPen className="size-4" /> Mark studied</Button>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          );
        })}
      </section>
    </div>
  );
}

export default function TeachingsPage() {
  return <RequireAuth><BowoConsentGate><Teachings /></BowoConsentGate></RequireAuth>;
}
