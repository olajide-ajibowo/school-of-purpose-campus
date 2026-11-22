import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Authenticated, Unauthenticated, AuthLoading } from "convex/react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, ArrowRight, BookOpen, Compass } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { cn } from "@/lib/utils.ts";
import { EXPERIENCE_QUESTIONS, MAX_ANSWER_LENGTH } from "@/convex/blueprintExperience/questions.ts";
import AvatarPanel from "./avatar-panel.tsx";
import BlueprintStory from "./blueprint-story.tsx";

type Phase = "intro" | "ask" | "avatar" | "story";

export default function BlueprintExperience() {
  return (
    <div className="mx-auto max-w-xl">
      <AuthLoading><Skeleton className="h-64 w-full rounded-2xl" /></AuthLoading>
      <Unauthenticated>
        <div className="space-y-3 rounded-2xl border bg-card/70 p-6 text-center">
          <Compass className="mx-auto size-8 text-primary" />
          <h2 className="font-serif text-2xl font-semibold">The Prophetic Blueprint Experience</h2>
          <p className="text-sm text-muted-foreground">Sign in to begin. Your answers are private to you.</p>
          <SignInButton />
        </div>
      </Unauthenticated>
      <Authenticated><Journey /></Authenticated>
    </div>
  );
}

function Journey() {
  const saved = useQuery(api.blueprintExperience.experience.mine, {});
  const save = useMutation(api.blueprintExperience.experience.saveAnswers);
  const [phase, setPhase] = useState<Phase>("intro");
  const [idx, setIdx] = useState(0);
  const [draft, setDraft] = useState<Record<string, string> | null>(null);
  const [saving, setSaving] = useState(false);

  if (saved === undefined) return <Skeleton className="h-64 w-full rounded-2xl" />;
  const answers = draft ?? saved?.answers ?? {};
  const answeredCount = EXPERIENCE_QUESTIONS.filter((q) => answers[q.id]?.trim()).length;
  const q = EXPERIENCE_QUESTIONS[idx];
  const value = answers[q.id] ?? "";
  const setValue = (text: string) => setDraft({ ...answers, [q.id]: text });

  const persist = async (then: () => void) => {
    setSaving(true);
    try {
      await save({ answers });
      then();
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Your answers could not be saved. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const goNext = () => {
    if (idx + 1 < EXPERIENCE_QUESTIONS.length) setIdx(idx + 1);
    else void persist(() => { setDraft(null); setPhase("avatar"); });
  };

  if (phase === "intro") {
    return (
      <div className="space-y-4 rounded-2xl border bg-card/70 p-6 backdrop-blur-xl">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">A guided conversation</p>
        <h2 className="font-serif text-3xl font-semibold">The Prophetic Blueprint Experience</h2>
        <p className="text-muted-foreground">
          A guide asks you {EXPERIENCE_QUESTIONS.length} questions drawn from the book. You answer by tapping or writing freely, and skip any optional one. At the end you can create a symbolic visual from your answers.
        </p>
        <p className="text-xs text-muted-foreground">
          This is a space for reflection. Nothing here is a revelation of God's will for you. Your answers are private and only you can see them.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => { setIdx(0); setPhase("ask"); }}>{saved ? "Review my answers" : "Begin"} <ArrowRight className="size-4" /></Button>
          {saved && <Button variant="secondary" onClick={() => setPhase("avatar")}>See my visual</Button>}
        </div>
      </div>
    );
  }

  if (phase === "story") {
    return <BlueprintStory answers={saved?.answers ?? {}} avatarUrl={saved?.avatarUrl ?? null} onExit={() => setPhase("avatar")} />;
  }

  if (phase === "avatar") {
    return <AvatarPanel onStory={() => setPhase("story")} answeredCount={saved?.answers ? Object.keys(saved.answers).length : 0} onEdit={() => { setIdx(0); setPhase("ask"); }} />;
  }

  return (
    <div className="space-y-4">
      <div className="space-y-1">
        <Progress value={((idx + 1) / EXPERIENCE_QUESTIONS.length) * 100} />
        <p className="text-right text-xs text-muted-foreground">{idx + 1} of {EXPERIENCE_QUESTIONS.length}</p>
      </div>
      <AnimatePresence mode="wait">
        <motion.div key={q.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="space-y-4">
          <div className="rounded-2xl rounded-tl-sm bg-primary p-4 text-primary-foreground shadow-md">
            <p className="font-serif text-lg leading-snug">{q.prompt}</p>
            <p className="mt-2 flex items-center gap-1.5 text-xs opacity-75"><BookOpen className="size-3.5" /> {q.book}</p>
          </div>
          {q.options && (
            <div className="flex flex-wrap gap-2">
              {q.options.map((o) => (
                <button
                  key={o}
                  onClick={() => setValue(o)}
                  className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-sm transition", value === o ? "border-primary bg-primary text-primary-foreground" : "bg-card/70 hover:border-primary/50")}
                >
                  {o}
                </button>
              ))}
            </div>
          )}
          <Textarea rows={4} maxLength={MAX_ANSWER_LENGTH} value={value} onChange={(e) => setValue(e.target.value)} placeholder={q.placeholder} />
          {q.optional && <p className="text-xs text-muted-foreground">Optional. Skip it if you prefer.</p>}
        </motion.div>
      </AnimatePresence>
      <div className="flex items-center justify-between gap-2">
        <Button variant="ghost" onClick={() => (idx === 0 ? setPhase("intro") : setIdx(idx - 1))}><ArrowLeft className="size-4" /> Back</Button>
        <Button onClick={goNext} disabled={saving || (!q.optional && !value.trim())}>
          {idx + 1 === EXPERIENCE_QUESTIONS.length ? "Save and continue" : value.trim() ? "Next" : "Skip"} <ArrowRight className="size-4" />
        </Button>
      </div>
    </div>
  );
}
