import { useQuery, useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import type { FunctionReturnType } from "convex/server";
import { Award, Bot, Crown, Save, Ticket, Timer } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { parseMoney } from "@/convex/lib/pricing.ts";
import type { PlanSettings } from "@/convex/lib/planSettings.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { useFields } from "../../_lib/use-fields.ts";

type Saved = FunctionReturnType<typeof api.payments.plans.adminPlanSettings>;
type FieldKey = keyof PlanSettings;
type Field = { key: FieldKey; label: string; money?: boolean; suffix?: string };

const GROUPS: { title: string; icon: typeof Ticket; hint: string; fields: Field[] }[] = [
  { title: "Campus Pass prices", icon: Ticket, hint: "Shown on the Pricing section. Changes apply to new sign-ups; give students 30 days' notice.", fields: [
    { key: "monthlyNgn", label: "Monthly (₦)", money: true },
    { key: "termNgn", label: "Term, 3 months (₦)", money: true },
    { key: "annualNgn", label: "Annual (₦)", money: true },
  ] },
  { title: "Grace period", icon: Timer, hint: "How long a lapsed Pass keeps lessons open before pausing. Work is never deleted.", fields: [
    { key: "graceDays", label: "Grace days", suffix: "days" },
  ] },
  { title: "BOWO AI fair use", icon: Bot, hint: "Messages each student can send to BOWO.", fields: [
    { key: "bowoFreePerMonth", label: "Free students, per month", suffix: "messages" },
    { key: "bowoPassPerDay", label: "Pass holders, per day", suffix: "messages" },
  ] },
  { title: "Founding members", icon: Crown, hint: "The first subscribers keep their price for a set time.", fields: [
    { key: "foundingCap", label: "Founding places", suffix: "people" },
    { key: "foundingLockMonths", label: "Price locked for", suffix: "months" },
  ] },
  { title: "Certificate rule", icon: Award, hint: "Paid months in a row before a certificate can be claimed. Term and Annual count as 3. Exams and an approved Blueprint defence are also needed.", fields: [
    { key: "certificateMinMonths", label: "Paid months needed", suffix: "months" },
  ] },
];

const ALL_FIELDS = GROUPS.flatMap((g) => g.fields);

function toText(s: Saved): Record<FieldKey, string> {
  const out = {} as Record<FieldKey, string>;
  for (const f of ALL_FIELDS) out[f.key] = f.money ? String(s[f.key] / 100) : String(s[f.key]);
  return out;
}

function Form({ saved }: { saved: Saved }) {
  const { values, set } = useFields(toText(saved));
  const save = useMutation(api.payments.plans.savePlanSettings);
  const run = useAction(async () => {
    const parsed = {} as PlanSettings;
    for (const f of ALL_FIELDS) {
      const raw = values[f.key].trim();
      const n = f.money ? parseMoney(raw) : /^\d+$/.test(raw) ? Number(raw) : null;
      if (n === null) throw new ConvexError({ message: `Check "${f.label}". Use whole numbers only.` });
      parsed[f.key] = n;
    }
    await save(parsed);
  }, "Settings saved");

  return (
    <div className="space-y-4">
      <div className="grid gap-4 md:grid-cols-2">
        {GROUPS.map((g) => (
          <section key={g.title} className="space-y-3 rounded-2xl border border-foreground/10 bg-card p-4">
            <div className="space-y-0.5">
              <h4 className="flex items-center gap-2 font-semibold"><g.icon className="size-4 text-primary" /> {g.title}</h4>
              <p className="text-xs text-muted-foreground">{g.hint}</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {g.fields.map((f) => (
                <div key={f.key} className="space-y-1">
                  <Label htmlFor={f.key} className="text-xs">{f.label}</Label>
                  <div className="relative">
                    <Input id={f.key} inputMode="decimal" value={values[f.key]} onChange={set(f.key)} className={f.suffix ? "pr-20" : undefined} />
                    {f.suffix && <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">{f.suffix}</span>}
                  </div>
                </div>
              ))}
            </div>
            {g.title === "Founding members" && <p className="text-xs text-muted-foreground">{saved.foundingTaken} of {saved.foundingCap} places taken.</p>}
          </section>
        ))}
      </div>
      <div className="flex justify-end">
        <Button disabled={run.pending} onClick={() => void run.run()}><Save className="size-4" /> Save settings</Button>
      </div>
    </div>
  );
}

export default function PlanSettingsPanel() {
  const saved = useQuery(api.payments.plans.adminPlanSettings, {});
  if (saved === undefined) return <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40 rounded-2xl" />)}</div>;
  return <Form saved={saved} />;
}
