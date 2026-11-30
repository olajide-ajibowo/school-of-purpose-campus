import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { Link } from "react-router-dom";
import { Hourglass, Repeat } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { fmtDate } from "@/lib/dates.ts";
import { cn } from "@/lib/utils.ts";

// Offered to a student who has not passed an exam: rather than only retaking it, they can
// repeat the classes with a later intake of the same programme. The school approves the request.
export default function RepeatClasses({ className }: { className?: string }) {
  const options = useQuery(api.academics.repeat.myOptions, {});
  const apply = useMutation(api.academics.repeat.apply);
  const [choice, setChoice] = useState<Record<string, string>>({});
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  if (!options || options.length === 0) return null;

  const send = async (enrolmentId: Id<"enrolments">, cohortId: string) => {
    setBusy(true);
    try {
      await apply({ enrolmentId, cohortId: cohortId as Id<"cohorts">, note: note.trim() || undefined });
      toast.success("Request sent. The school will email you when it is approved.");
      setNote("");
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not send the request.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className={cn("space-y-4", className)}>
      {options.map((o) => {
        const picked = choice[o.enrolmentId] ?? o.cohorts[0]?._id ?? "";
        return (
          <section key={o.enrolmentId} className="rounded-3xl border border-chart-3/40 bg-chart-3/10 p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-full bg-chart-3/20 text-chart-3"><Repeat className="size-5" aria-hidden="true" /></span>
              <div className="min-w-0 flex-1 space-y-1">
                <h2 className="font-serif text-xl font-semibold">Not passed yet? You can repeat the classes</h2>
                <p className="text-sm text-muted-foreground">
                  You haven't passed {o.failed.map((f) => `${f.title} (best ${f.best}%, pass mark ${f.passMark}%)`).join(", ")} in {o.programmeTitle}.
                  Instead of only retaking the exam, you can join a later intake and sit the classes again. Your lessons stay marked as done, and your exams start again with a full set of attempts.
                </p>
                {o.repeatFee === "free" && <p className="text-sm font-medium">Repeating is free: you have already paid for this programme.</p>}
                {o.repeatFee === "pay" && <p className="text-sm font-medium">This programme has a fee for each intake, so you will be asked to pay once your request is approved.</p>}
              </div>
            </div>

            {o.request?.status === "submitted" ? (
              <p className="mt-4 flex items-center gap-2 rounded-xl bg-card p-3 text-sm">
                <Hourglass className="size-4 text-primary" aria-hidden="true" /> Your request to repeat with {o.request.cohortName} is with the admissions team. We'll email you when it's approved.
              </p>
            ) : o.cohorts.length === 0 ? (
              <p className="mt-4 rounded-xl bg-card p-3 text-sm">
                No later intake is open yet. Keep an eye on <Link to="/admissions" className="text-primary underline">Admissions</Link>; you can ask to repeat as soon as the next one opens.
              </p>
            ) : (
              <div className="mt-4 space-y-3 rounded-xl bg-card p-4">
                {o.request?.status === "declined" && o.request.reason && (
                  <p className="text-sm text-muted-foreground">Your last request was not approved: {o.request.reason}</p>
                )}
                <fieldset className="space-y-2">
                  <legend className="text-sm font-medium">Choose the intake to repeat with</legend>
                  {o.cohorts.map((c) => (
                    <label key={c._id} className="flex cursor-pointer items-center gap-2 text-sm">
                      <input type="radio" name={`repeat-${o.enrolmentId}`} value={c._id} checked={picked === c._id} onChange={() => setChoice({ ...choice, [o.enrolmentId]: c._id })} className="brand-surface accent-[var(--primary)]" />
                      {c.name} <span className="text-muted-foreground">({fmtDate(c.startDate)} to {fmtDate(c.endDate)})</span>
                    </label>
                  ))}
                </fieldset>
                <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Anything the school should know (optional)" aria-label="Note to the school" />
                <Button disabled={busy || !picked} onClick={() => void send(o.enrolmentId, picked)}><Repeat className="size-4" /> Ask to repeat the classes</Button>
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
}
