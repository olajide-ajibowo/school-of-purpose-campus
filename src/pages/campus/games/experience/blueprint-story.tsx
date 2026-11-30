import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useMutation } from "convex/react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { ArrowRight, BookOpen, Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";
import { DOT_ITEMS, FUTURES, OBSTACLES, PATHS } from "./story-content.ts";
import type { PathId } from "./story-content.ts";

type Props = { answers: Record<string, string>; avatarUrl: string | null; onExit: () => void };
type Step = "cinema" | "path" | "dots" | "obstacle" | "future" | "end";

const CINEMA_LINES = [
  "Before you were formed, you were known.",
  "The book says: \"everybody is born pregnant\", and your purpose is already in your spirit.",
  "This is not a prediction. It is a walk through what you told us, and what the book teaches.",
];

const fade = { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 }, exit: { opacity: 0 } };

export default function BlueprintStory({ answers, avatarUrl, onExit }: Props) {
  const [step, setStep] = useState<Step>("cinema");
  const [line, setLine] = useState(0);
  const [path, setPath] = useState<PathId | null>(null);
  const [lit, setLit] = useState<string[]>([]);
  const [obs, setObs] = useState(0);
  const [picked, setPicked] = useState<number | null>(null);
  const [aligned, setAligned] = useState(0);
  const [future, setFuture] = useState<number | null>(null);

  const saveStory = useMutation(api.blueprintExperience.experience.saveStory);
  const dots = DOT_ITEMS.filter((d) => answers[d.qid]?.trim());
  const chosenPath = PATHS.find((p) => p.id === path);
  const obstacle = OBSTACLES[obs];

  const nextLine = () => (line + 1 < CINEMA_LINES.length ? setLine(line + 1) : setStep("path"));
  const answerObstacle = (i: number) => {
    setPicked(i);
    if (obstacle.choices[i].aligned) setAligned((n) => n + 1);
  };
  const nextObstacle = () => {
    setPicked(null);
    if (obs + 1 < OBSTACLES.length) setObs(obs + 1);
    else setStep("future");
  };

  const finish = async () => {
    setStep("end");
    try {
      await saveStory({ path: chosenPath?.title ?? "", connected: lit.length, aligned, total: OBSTACLES.length, future: future !== null ? FUTURES[future].text : "" });
    } catch {
      toast.error("Your story result could not be saved, but you can still continue.");
    }
  };

  return (
    <div className="brand-surface overflow-hidden rounded-2xl border bg-primary text-primary-foreground shadow-lg">
      <div className="min-h-[26rem] space-y-5 p-5 sm:p-7">
        <AnimatePresence mode="wait">
          {step === "cinema" && (
            <motion.div key={`c${line}`} {...fade} transition={{ duration: 0.6 }} className="flex min-h-80 flex-col items-center justify-center gap-6 text-center">
              {avatarUrl && line === 0 && <img src={avatarUrl} alt="" className="size-32 rounded-full object-cover ring-4 ring-primary-foreground/30" />}
              <p className="max-w-md text-balance font-serif text-2xl leading-snug sm:text-3xl">{CINEMA_LINES[line]}</p>
              <Button variant="secondary" onClick={nextLine}>{line + 1 < CINEMA_LINES.length ? "Continue" : "Choose your path"} <ArrowRight className="size-4" /></Button>
            </motion.div>
          )}

          {step === "path" && (
            <motion.div key="path" {...fade} className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest opacity-70">Choose your path</p>
              <h3 className="font-serif text-2xl">Where does your journey start tonight?</h3>
              <div className="grid gap-2">
                {PATHS.map((p) => (
                  <button key={p.id} onClick={() => setPath(p.id)} className={cn("cursor-pointer rounded-xl border p-3 text-left transition", path === p.id ? "border-primary-foreground bg-primary-foreground text-primary" : "border-primary-foreground/30 bg-primary-foreground/10 hover:bg-primary-foreground/20")}>
                    <p className="font-semibold">{p.title}</p>
                    <p className="text-sm opacity-80">{p.hint}</p>
                  </button>
                ))}
              </div>
              {chosenPath && (
                <motion.div {...fade} className="space-y-2 rounded-xl bg-background p-4 text-foreground">
                  <p className="text-sm">{chosenPath.teaching}</p>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><BookOpen className="size-3.5" /> {chosenPath.book}</p>
                  {chosenPath.echoIds.some((id) => answers[id]?.trim()) && (
                    <div className="rounded-lg bg-muted p-3 text-sm">
                      <p className="text-xs text-muted-foreground">{chosenPath.echoLead}</p>
                      {chosenPath.echoIds.filter((id) => answers[id]?.trim()).map((id) => <p key={id} className="mt-1 italic">"{answers[id]}"</p>)}
                    </div>
                  )}
                  <Button size="sm" onClick={() => setStep("dots")}>Build my blueprint <ArrowRight className="size-4" /></Button>
                </motion.div>
              )}
            </motion.div>
          )}

          {step === "dots" && (
            <motion.div key="dots" {...fade} className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest opacity-70">Connect the dots</p>
              <h3 className="font-serif text-2xl">Tap each point to join your answers to the blueprint</h3>
              {dots.length === 0 ? (
                <p className="text-sm opacity-80">You have not answered the questions that map to blueprint items yet. Go back and answer a few, then return.</p>
              ) : (
                <ol className="relative space-y-2 pl-6">
                  <span className="absolute bottom-3 left-[0.6rem] top-3 w-0.5 rounded-full bg-primary-foreground/25" />
                  {dots.map((d) => {
                    const on = lit.includes(d.qid);
                    return (
                      <li key={d.qid} className="relative">
                        <span className={cn("absolute -left-[1.55rem] top-3 size-3 rounded-full border-2 transition", on ? "border-primary-foreground bg-primary-foreground shadow-[0_0_12px_3px] shadow-primary-foreground/60" : "border-primary-foreground/50")} />
                        <button onClick={() => setLit(on ? lit : [...lit, d.qid])} className={cn("w-full cursor-pointer rounded-xl border p-3 text-left transition", on ? "border-primary-foreground bg-primary-foreground text-primary" : "border-primary-foreground/30 bg-primary-foreground/10 hover:bg-primary-foreground/20")}>
                          <p className="text-xs font-semibold uppercase tracking-wider">{d.item} <span className="font-normal opacity-70">({d.book})</span></p>
                          {on ? (
                            <>
                              <p className="mt-1 text-sm italic">"{answers[d.qid]}"</p>
                              <p className="mt-1 text-xs opacity-75">{d.why}</p>
                            </>
                          ) : (
                            <p className="text-sm opacity-80">Tap to connect</p>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ol>
              )}
              <Button variant="secondary" disabled={dots.length > 0 && lit.length < dots.length} onClick={() => setStep("obstacle")}>
                {dots.length > 0 && lit.length < dots.length ? `${dots.length - lit.length} left to connect` : "Face the obstacles"} <ArrowRight className="size-4" />
              </Button>
            </motion.div>
          )}

          {step === "obstacle" && (
            <motion.div key={obstacle.id} {...fade} className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest opacity-70">Obstacle {obs + 1} of {OBSTACLES.length}</p>
              <h3 className="font-serif text-2xl">{obstacle.title}</h3>
              <p className="opacity-90">{obstacle.scene}</p>
              <div className="grid gap-2">
                {obstacle.choices.map((c, i) => (
                  <button key={c.text} disabled={picked !== null} onClick={() => answerObstacle(i)} className={cn("cursor-pointer rounded-xl border p-3 text-left text-sm transition disabled:cursor-default", picked === i ? "border-primary-foreground bg-primary-foreground text-primary" : "border-primary-foreground/30 bg-primary-foreground/10 hover:bg-primary-foreground/20", picked !== null && picked !== i && "opacity-50")}>{c.text}</button>
                ))}
              </div>
              {picked !== null && (
                <motion.div {...fade} className="space-y-2 rounded-xl bg-background p-4 text-foreground">
                  <p className="text-sm">{obstacle.choices[picked].feedback}</p>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><BookOpen className="size-3.5" /> {obstacle.book}</p>
                  <Button size="sm" onClick={nextObstacle}>Continue <ArrowRight className="size-4" /></Button>
                </motion.div>
              )}
            </motion.div>
          )}

          {step === "future" && (
            <motion.div key="future" {...fade} className="space-y-4">
              <p className="text-xs font-semibold uppercase tracking-widest opacity-70">Future scenarios</p>
              <h3 className="font-serif text-2xl">The road ahead forks. How do you step into it?</h3>
              {answers["small-step"]?.trim() && <p className="rounded-xl bg-primary-foreground/10 p-3 text-sm italic">You wrote: "{answers["small-step"]}"</p>}
              <div className="grid gap-2">
                {FUTURES.map((f, i) => (
                  <button key={f.text} onClick={() => setFuture(i)} className={cn("cursor-pointer rounded-xl border p-3 text-left text-sm transition", future === i ? "border-primary-foreground bg-primary-foreground text-primary" : "border-primary-foreground/30 bg-primary-foreground/10 hover:bg-primary-foreground/20")}>{f.text}</button>
                ))}
              </div>
              {future !== null && (
                <motion.div {...fade} className="space-y-2 rounded-xl bg-background p-4 text-foreground">
                  <p className="text-sm">{FUTURES[future].outcome}</p>
                  <p className="flex items-center gap-1.5 text-xs text-muted-foreground"><BookOpen className="size-3.5" /> The Charm in Smallness</p>
                  <Button size="sm" onClick={finish}>Finish the story <ArrowRight className="size-4" /></Button>
                </motion.div>
              )}
            </motion.div>
          )}

          {step === "end" && (
            <motion.div key="end" {...fade} className="space-y-4 text-center">
              <Sparkles className="mx-auto size-8" />
              <h3 className="font-serif text-3xl">Your story, for now</h3>
              <ul className="mx-auto max-w-sm space-y-1 text-left text-sm">
                <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0" /> You started with {chosenPath?.title ?? "your path"}.</li>
                <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0" /> You connected {lit.length} of your answers to blueprint items.</li>
                <li className="flex gap-2"><Check className="mt-0.5 size-4 shrink-0" /> You chose in line with the book on {aligned} of {OBSTACLES.length} obstacles.</li>
              </ul>
              <p className="mx-auto max-w-sm text-xs opacity-75">This story is a reflection exercise built from your answers and the book. It is not a revelation of God's will. Take it to prayer and to people who can vet it with you.</p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button variant="secondary" onClick={() => { setStep("cinema"); setLine(0); setPath(null); setLit([]); setObs(0); setPicked(null); setAligned(0); setFuture(null); }}>Walk it again</Button>
                <Button variant="ghost" className="text-primary-foreground hover:bg-primary-foreground/10" onClick={onExit}>Back to my visual</Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
