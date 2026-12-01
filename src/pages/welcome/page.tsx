import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { cn } from "@/lib/utils.ts";
import { useProgrammeSummary } from "@/hooks/use-programme-summary.ts";
import TourVideo from "@/components/tour-video.tsx";

const INTERESTS = ["Calling and purpose", "Strengths and gifts", "Career direction", "Leadership", "Service and ministry", "Entrepreneurship", "Writing and teaching", "Personal growth"];
const STAGES = [
  ["Awaken", "Look Up", "Ask deeper questions about purpose, meaning and direction."],
  ["Discover", "Look Within", "Explore strengths, gifts, experiences, values and areas of contribution."],
  ["Become", "Character and Discipline", "Develop the knowledge, character and capabilities to pursue purpose."],
  ["Deploy", "Look Around You", "Translate learning into action, service, projects and real-world contribution."],
] as const;

type Step = "terms" | "about" | "welcome";

export default function WelcomePage() {
  const summary = useProgrammeSummary();
  const profile = useQuery(api.users.myProfile, {});
  const getUrl = useMutation(api.users.generateAvatarUploadUrl);
  const save = useMutation(api.users.completeOnboarding);
  const navigate = useNavigate();
  const [step, setStepRaw] = useState<Step>("terms");
  // Each step is a new screen, so start it at the top of the page.
  const setStep = (next: Step) => {
    setStepRaw(next);
    window.scrollTo({ top: 0 });
  };
  const [agreed, setAgreed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [name, setName] = useState("");
  const [displayName, setDisplayName] = useState("");
  const [country, setCountry] = useState("");
  const [reason, setReason] = useState("");
  const [goals, setGoals] = useState("");
  const [interests, setInterests] = useState<string[]>([]);
  const [avatar, setAvatar] = useState<File | null>(null);

  if (profile === undefined) return <Skeleton className="mx-auto h-96 max-w-xl" />;
  if (profile === null) return null;
  const alreadyDone = !!profile.onboardedAt && step !== "welcome";
  const termsOk = agreed || !!profile.termsAcceptedAt;

  const finish = async (skipAnswers: boolean) => {
    setBusy(true);
    try {
      let avatarStorageId: Id<"_storage"> | undefined;
      if (avatar && !skipAnswers) {
        const target = await getUrl({});
        const res = await fetch(target, { method: "POST", headers: { "Content-Type": avatar.type }, body: avatar });
        if (!res.ok) throw new Error("upload");
        avatarStorageId = ((await res.json()) as { storageId: Id<"_storage"> }).storageId;
      }
      await save(skipAnswers
        ? { termsAccepted: termsOk }
        : { termsAccepted: termsOk, name, displayName, country, reason, goals, interests, avatarStorageId });
      setStep("welcome");
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not save. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  };

  const toggle = (i: string) => setInterests((cur) => (cur.includes(i) ? cur.filter((x) => x !== i) : [...cur, i]));

  return (
    <div className="mx-auto max-w-xl space-y-6">
      {step === "terms" && (
        <>
          <h1 className="text-3xl font-semibold">Welcome to School of Purpose</h1>
          <p className="text-muted-foreground">Before you begin, please read and accept how the campus works.</p>
          {profile.termsAcceptedAt ? (
            <p className="rounded-2xl border bg-card p-4 text-sm">You have already accepted the Terms of Use and Privacy Policy.</p>
          ) : (
            <label className="flex cursor-pointer items-start gap-3 rounded-2xl border bg-card p-4 text-sm">
              <Checkbox checked={agreed} onCheckedChange={(c) => setAgreed(c === true)} className="mt-0.5" />
              <span>
                I agree to the <Link className="text-primary underline" target="_blank" to="/policies/terms">Terms of Use</Link> and
                the <Link className="text-primary underline" target="_blank" to="/policies/privacy">Privacy Policy</Link>. I have also seen the{" "}
                <Link className="text-primary underline" target="_blank" to="/policies/acceptable-use">community guidelines</Link>.
              </span>
            </label>
          )}
          <Button disabled={!termsOk} onClick={() => setStep("about")}>Continue</Button>
          {alreadyDone && <p className="text-xs text-muted-foreground">You can update these answers any time.</p>}
        </>
      )}

      {step === "about" && (
        <>
          <h1 className="text-3xl font-semibold">Tell us about you</h1>
          <p className="text-muted-foreground">Every question is optional. Skip anything you like.</p>
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1"><Label htmlFor="n">Full name</Label><Input id="n" value={name} onChange={(e) => setName(e.target.value)} placeholder={profile.name ?? "John Smith"} /></div>
              <div className="space-y-1"><Label htmlFor="d">Display name</Label><Input id="d" value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="John" /></div>
            </div>
            <div className="space-y-1"><Label htmlFor="c">Country</Label><Input id="c" value={country} onChange={(e) => setCountry(e.target.value)} placeholder="Nigeria" /></div>
            <div className="space-y-1"><Label>Profile picture</Label><Input type="file" accept="image/*" onChange={(e) => setAvatar(e.target.files?.[0] ?? null)} /></div>
            <div className="space-y-2">
              <Label>What would you like to explore?</Label>
              <div className="flex flex-wrap gap-2">
                {INTERESTS.map((i) => (
                  <button key={i} type="button" onClick={() => toggle(i)} aria-pressed={interests.includes(i)}
                    className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-sm", interests.includes(i) ? "border-primary bg-primary text-primary-foreground" : "bg-card")}>
                    {i}
                  </button>
                ))}
              </div>
            </div>
            <div className="space-y-1"><Label htmlFor="r">Why are you joining?</Label><Textarea id="r" rows={3} value={reason} onChange={(e) => setReason(e.target.value)} /></div>
            <div className="space-y-1"><Label htmlFor="g">What do you hope to achieve?</Label><Textarea id="g" rows={3} value={goals} onChange={(e) => setGoals(e.target.value)} /></div>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button disabled={busy} onClick={() => finish(false)}>{busy ? "Saving..." : "Save and continue"}</Button>
            <Button variant="ghost" disabled={busy} onClick={() => finish(true)}>Skip for now</Button>
          </div>
        </>
      )}

      {step === "welcome" && (
        <>
          <h1 className="text-3xl font-semibold">You are in. Welcome.</h1>
          <p className="text-muted-foreground">
            School of Purpose helps you discover purpose, develop your potential and be intentional about your contribution. Your journey moves through four phases. {summary}
          </p>
          <ol className="space-y-2">
            {STAGES.map(([n, tag, t], i) => (
              <li key={n} className="flex gap-3 rounded-2xl border bg-card p-3">
                <span className="font-serif text-2xl text-primary/70">0{i + 1}</span>
                <span><span className="block font-semibold uppercase tracking-widest">{n} <span className="font-medium normal-case tracking-normal text-primary">· {tag}</span></span><span className="text-sm text-muted-foreground">{t}</span></span>
              </li>
            ))}
          </ol>
          <TourVideo compact />
          <div className="rounded-2xl border bg-muted/50 p-4 text-sm">
            <p className="font-semibold">Your next step: enrol in a programme.</p>
            <p className="text-muted-foreground">Your account does not include programme or staff access automatically. Open Admissions, choose a programme and apply. The School confirms your enrolment.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => navigate("/admissions")}>Explore Programmes</Button>
            <Button variant="secondary" onClick={() => navigate("/dashboard")}>Go to my dashboard</Button>
          </div>
        </>
      )}
    </div>
  );
}
