import { useEffect, useMemo, useRef, useState } from "react";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { ArrowLeft, ArrowRight, Check, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { cn } from "@/lib/utils.ts";
import { ABOUT, COMMIT, NON_STUDENT_PLEDGE, SPIRIT, type Q, type Role } from "../_lib/roles.ts";
import VoiceNote from "./voice-note.tsx";

type Val = string | string[] | Record<string, number>;
type Step = Q & { section: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const draftKey = (role: string) => `sop-volunteer-${role}`;

function load(role: string): Record<string, Val> {
  try { return JSON.parse(localStorage.getItem(draftKey(role)) ?? "{}"); } catch { return {}; }
}

function asText(v: Val | undefined): string {
  if (v === undefined) return "";
  if (typeof v === "string") return v.trim();
  if (Array.isArray(v)) return v.join(", ");
  return Object.entries(v).map(([k, n]) => `${k}: ${n}/5`).join("\n");
}

export default function ApplicationFlow({ role, onClose }: { role: Role; onClose: () => void }) {
  const [ans, setAns] = useState<Record<string, Val>>(() => load(role.id));
  const [voice, setVoice] = useState<Blob | null>(null);
  const [i, setI] = useState(0);
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [trap, setTrap] = useState("");
  const uploadUrl = useMutation(api.vacancies.voiceUploadUrl);
  const submit = useMutation(api.vacancies.submit);
  const panel = useRef<HTMLDivElement>(null);

  const connection = typeof ans["Connection to the School"] === "string" ? (ans["Connection to the School"] as string) : "";
  const steps: Step[] = useMemo(() => {
    const about = ABOUT.filter((q) => q.key !== "Cohort" || ["Ex-student", "Current student"].includes(connection));
    const commit = COMMIT.map((q) =>
      q.type === "confirm" && connection === "Not yet a student" ? { ...q, items: [...q.items, NON_STUDENT_PLEDGE] } : q,
    );
    return [
      ...about.map((q) => ({ ...q, section: "About you" })),
      ...SPIRIT.map((q) => ({ ...q, section: "The spirit of the School" })),
      ...role.questions.map((q) => ({ ...q, section: role.title })),
      ...commit.map((q) => ({ ...q, section: "Commitment" })),
    ];
  }, [role, connection]);

  const step = steps[Math.min(i, steps.length - 1)];
  const last = i >= steps.length - 1;

  useEffect(() => {
    try { localStorage.setItem(draftKey(role.id), JSON.stringify(ans)); } catch { /* storage may be unavailable */ }
  }, [ans, role.id]);

  useEffect(() => {
    panel.current?.querySelector<HTMLElement>("input,textarea,button[data-first]")?.focus();
  }, [i]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  const set = (key: string, v: Val) => setAns((a) => ({ ...a, [key]: v }));
  const val = ans[step.key];

  const problem = (): string | null => {
    const text = asText(val);
    if (step.type === "voice") return null;
    if (step.type === "scale") return step.items.every((it) => (val as Record<string, number> | undefined)?.[it]) ? null : "Rate each line to continue.";
    if (step.type === "confirm") return step.items.every((it) => (val as string[] | undefined)?.includes(it)) ? null : "Please tick each one to continue.";
    if (step.optional) return null;
    if (!text) return "This one needs an answer.";
    if (step.type === "email" && !EMAIL.test(text)) return "That email doesn't look right.";
    if (step.type === "tel" && text.replace(/\D/g, "").length < 7) return "Add your full WhatsApp number.";
    return null;
  };

  const [shake, setShake] = useState("");
  const next = async () => {
    const p = problem();
    if (p) { setShake(p); return; }
    setShake("");
    if (!last) { setI(i + 1); return; }
    setSending(true);
    try {
      let voiceId: string | undefined;
      if (voice) {
        const url = await uploadUrl({});
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": voice.type }, body: voice });
        if (res.ok) voiceId = ((await res.json()) as { storageId: string }).storageId;
      }
      const answers: Record<string, string> = {};
      for (const s of steps) {
        if (["Full name", "Email", "WhatsApp", "Voice note"].includes(s.key)) continue;
        const t = asText(ans[s.key]);
        const extra = asText(ans[`${s.key} (why)`]);
        if (t) answers[s.key] = extra ? `${t}\nWhy: ${extra}` : t;
      }
      await submit({
        role: role.id,
        name: asText(ans["Full name"]),
        email: asText(ans["Email"]),
        whatsapp: asText(ans["WhatsApp"]),
        connection,
        answers,
        voiceId: voiceId as never,
        website: trap,
      });
      try { localStorage.removeItem(draftKey(role.id)); } catch { /* ignore */ }
      setDone(true);
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "We couldn't send your application. Please try again.");
    } finally {
      setSending(false);
    }
  };

  const first = (ans["Full name"] as string | undefined)?.trim().split(/\s+/)[0];

  return (
    <div className="fixed inset-0 z-50 flex items-stretch justify-center bg-sidebar/80 backdrop-blur-sm sm:items-center sm:p-6" role="dialog" aria-modal="true" aria-label={`Apply: ${role.title}`}>
      <div ref={panel} className="relative flex w-full max-w-2xl flex-col overflow-hidden bg-background sm:max-h-[90dvh] sm:rounded-3xl sm:shadow-2xl">
        <div className="h-1.5 bg-muted">
          <div className="h-full bg-accent transition-[width] duration-500 ease-out" style={{ width: `${done ? 100 : (i / steps.length) * 100}%` }} />
        </div>
        <div className="flex items-center justify-between gap-3 px-5 pt-4 sm:px-8">
          <p className="truncate text-sm font-medium text-primary">{done ? role.title : step.section}</p>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close. Your answers are saved."><X className="size-5" /></Button>
        </div>

        {done ? (
          <div className="flex flex-1 flex-col items-start justify-center gap-5 px-5 py-12 sm:px-8">
            <div className="grid size-16 place-items-center rounded-full bg-accent text-accent-foreground"><Check className="size-8" /></div>
            <h2 className="font-serif text-3xl font-semibold sm:text-4xl">Thank you for raising your hand{first ? `, ${first}` : ""}.</h2>
            <p className="max-w-md text-lg text-muted-foreground">We've received your application. We'll reach out on WhatsApp within 7 days.</p>
            <Button onClick={onClose} className="mt-2 rounded-full">Back to Vacancies</Button>
          </div>
        ) : (
          <form
            className="flex flex-1 flex-col overflow-y-auto"
            onSubmit={(e) => { e.preventDefault(); void next(); }}
          >
            <input type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={trap} onChange={(e) => setTrap(e.target.value)} name="website" />
            <div key={i} className="flex-1 animate-in fade-in slide-in-from-bottom-2 space-y-6 px-5 py-8 duration-300 sm:px-8 sm:py-10">
              <div className="space-y-2">
                <p className="text-sm text-muted-foreground">Question {i + 1} of {steps.length}</p>
                <h2 className="font-serif text-2xl font-semibold leading-snug text-balance sm:text-3xl">{step.q}</h2>
                {step.hint && <p className="text-muted-foreground">{step.hint}</p>}
              </div>
              <Field step={step} val={val} set={set} ans={ans} voice={voice} setVoice={setVoice} onPick={() => setShake("")} />
              {shake && <p role="alert" className="text-sm font-medium text-destructive">{shake}</p>}
            </div>
            <div className="sticky bottom-0 flex items-center justify-between gap-3 border-t bg-background px-5 py-4 sm:px-8">
              <Button type="button" variant="ghost" onClick={() => (i === 0 ? onClose() : setI(i - 1))}>
                <ArrowLeft className="size-4" />{i === 0 ? "Cancel" : "Back"}
              </Button>
              <Button type="submit" size="lg" className="rounded-full px-6" disabled={sending}>
                {sending ? <><Loader2 className="size-4 animate-spin" />Sending</> : last ? "Send application" : step.optional && !asText(val) && !(step.type === "voice" && voice) ? "Skip" : <>Continue<ArrowRight className="size-4" /></>}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function Field({ step, val, set, ans, voice, setVoice, onPick }: {
  step: Step; val: Val | undefined; set: (k: string, v: Val) => void; ans: Record<string, Val>;
  voice: Blob | null; setVoice: (b: Blob | null) => void; onPick: () => void;
}) {
  const pill = (on: boolean) => cn(
    "flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left text-base transition-colors",
    on ? "border-primary bg-primary/5 font-medium" : "border-border hover:border-primary/40",
  );
  switch (step.type) {
    case "text": case "email": case "tel":
      return <Input className="h-14 rounded-xl text-lg" type={step.type} inputMode={step.type === "tel" ? "tel" : undefined} autoComplete={step.type === "email" ? "email" : step.type === "tel" ? "tel" : step.key === "Full name" ? "name" : "off"} placeholder={step.placeholder} value={(val as string) ?? ""} onChange={(e) => set(step.key, e.target.value)} maxLength={300} />;
    case "textarea":
      return <Textarea className="min-h-36 rounded-xl text-base" placeholder={step.placeholder} value={(val as string) ?? ""} onChange={(e) => set(step.key, e.target.value)} maxLength={3000} />;
    case "choice":
      return (
        <div className="space-y-3">
          <div className="grid gap-2.5" role="radiogroup">
            {step.options.map((o, n) => (
              <button key={o} type="button" role="radio" aria-checked={val === o} data-first={n === 0 ? "" : undefined} className={pill(val === o)} onClick={() => { set(step.key, o); onPick(); }}>
                <span className={cn("grid size-5 shrink-0 place-items-center rounded-full border-2", val === o ? "border-primary bg-primary" : "border-muted-foreground/40")}>{val === o && <span className="size-2 rounded-full bg-primary-foreground" />}</span>
                {o}
              </button>
            ))}
          </div>
          {step.explain && val && (
            <div className="space-y-2 pt-2">
              <p className="text-sm font-medium">{step.explain}</p>
              <Input className="h-12 rounded-xl" value={(ans[`${step.key} (why)`] as string) ?? ""} onChange={(e) => set(`${step.key} (why)`, e.target.value)} maxLength={300} />
            </div>
          )}
        </div>
      );
    case "multi": {
      const cur = (val as string[]) ?? [];
      return (
        <div className="flex flex-wrap gap-2.5">
          {step.options.map((o, n) => {
            const on = cur.includes(o);
            return (
              <button key={o} type="button" aria-pressed={on} data-first={n === 0 ? "" : undefined} onClick={() => { set(step.key, on ? cur.filter((x) => x !== o) : [...cur, o]); onPick(); }}
                className={cn("inline-flex items-center gap-2 rounded-full border-2 px-4 py-2.5 transition-colors", on ? "border-primary bg-primary text-primary-foreground" : "border-border hover:border-primary/40")}>
                {on && <Check className="size-4" />}{o}
              </button>
            );
          })}
        </div>
      );
    }
    case "scale": {
      const cur = (val as Record<string, number>) ?? {};
      return (
        <div className="space-y-5">
          {step.items.map((it, row) => (
            <div key={it} className="space-y-2">
              <p className="font-medium">{it}</p>
              <div className="flex gap-2" role="radiogroup" aria-label={it}>
                {[1, 2, 3, 4, 5].map((n) => (
                  <button key={n} type="button" role="radio" aria-checked={cur[it] === n} data-first={row === 0 && n === 1 ? "" : undefined}
                    onClick={() => { set(step.key, { ...cur, [it]: n }); onPick(); }}
                    className={cn("grid size-12 place-items-center rounded-xl border-2 text-lg font-semibold transition-colors", cur[it] === n ? "border-primary bg-primary text-primary-foreground" : cur[it] && n < cur[it] ? "border-primary/30 bg-primary/10" : "border-border hover:border-primary/40")}>
                    {n}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      );
    }
    case "confirm": {
      const cur = (val as string[]) ?? [];
      return (
        <div className="grid gap-2.5">
          {step.items.map((it, n) => {
            const on = cur.includes(it);
            return (
              <button key={it} type="button" role="checkbox" aria-checked={on} data-first={n === 0 ? "" : undefined} className={pill(on)} onClick={() => { set(step.key, on ? cur.filter((x) => x !== it) : [...cur, it]); onPick(); }}>
                <span className={cn("grid size-6 shrink-0 place-items-center rounded-md border-2", on ? "border-primary bg-primary text-primary-foreground" : "border-muted-foreground/40")}>{on && <Check className="size-4" />}</span>
                {it}
              </button>
            );
          })}
        </div>
      );
    }
    case "voice":
      return <VoiceNote value={voice} onChange={setVoice} />;
  }
}
