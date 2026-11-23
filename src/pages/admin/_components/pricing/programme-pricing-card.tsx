import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { ACCESS_TYPE_LABELS, formatMoney, parseMoney, type AccessType, type Pricing } from "@/convex/lib/pricing.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";
import { toast } from "sonner";

type Row = { _id: Id<"programmes">; title: string; isPublished: boolean; pricing: Pricing };

const ACCESS_TYPES = Object.keys(ACCESS_TYPE_LABELS) as AccessType[];
const major = (kobo: number | undefined) => (kobo === undefined ? "" : String(kobo / 100));

// The form keeps typed text; it becomes kobo only when saved.
function draftOf(p: Pricing) {
  return {
    accessType: p.accessType,
    priceNgn: major(p.priceNgn || undefined),
    priceUsd: major(p.priceUsd),
    minimum: major(p.minimumAmountNgn),
    passDiscount: p.passDiscountPercent ? String(p.passDiscountPercent) : "",
    paymentTiming: p.paymentTiming,
    deadline: String(p.paymentDeadlineDays),
    parts: p.instalments.map((x) => ({ due: String(x.dueAfterDays), grace: String(x.graceDays) })),
    earlyBird: major(p.earlyBirdPriceNgn),
    earlyBirdEnds: p.earlyBirdEndsAt?.slice(0, 10) ?? "",
    weeks: String(p.durationWeeks),
    repeatPays: p.repeatPays === true,
  };
}
type Draft = ReturnType<typeof draftOf>;

function toPricing(d: Draft): Pricing | string {
  const money = (s: string, label: string, required: boolean) => {
    if (!s.trim()) return required ? `Enter ${label}.` : undefined;
    return parseMoney(s) ?? `${label[0].toUpperCase()}${label.slice(1)} is not a valid amount.`;
  };
  const chargeable = d.accessType === "paid" || d.accessType === "payWhatYouCan";
  const priceNgn = d.accessType === "paid" ? money(d.priceNgn, "the naira price", true) : 0;
  const priceUsd = chargeable ? money(d.priceUsd, "the dollar price", false) : undefined;
  const minimum = d.accessType === "payWhatYouCan" ? money(d.minimum, "the lowest amount", true) : undefined;
  const earlyBird = d.accessType === "paid" ? money(d.earlyBird, "the early-bird price", false) : undefined;
  for (const x of [priceNgn, priceUsd, minimum, earlyBird]) if (typeof x === "string") return x;
  if (earlyBird !== undefined && !d.earlyBirdEnds) return "Choose the day the early-bird price ends.";
  const int = (s: string) => (s.trim() === "" ? NaN : Number(s));
  return {
    accessType: d.accessType,
    priceNgn: priceNgn as number,
    priceUsd: priceUsd as number | undefined,
    minimumAmountNgn: minimum as number | undefined,
    passDiscountPercent: d.accessType === "paid" && d.passDiscount ? int(d.passDiscount) : undefined,
    paymentTiming: d.paymentTiming,
    paymentDeadlineDays: int(d.deadline),
    instalments: (d.accessType === "paid" ? d.parts : d.parts.slice(0, 1)).map((x) => ({ dueAfterDays: int(x.due), graceDays: int(x.grace) })),
    earlyBirdPriceNgn: earlyBird as number | undefined,
    // The early-bird price ends at the close of the chosen day in Nigeria (UTC+1).
    earlyBirdEndsAt: earlyBird !== undefined ? new Date(`${d.earlyBirdEnds}T23:59:59+01:00`).toISOString() : undefined,
    durationWeeks: int(d.weeks),
    repeatPays: d.repeatPays || undefined,
  };
}

function Field({ label, hint, children, className }: { label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label>{label}</Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function summary(p: Pricing): string {
  if (p.accessType === "paid") return `${formatMoney(p.priceNgn)}${p.priceUsd ? ` or ${formatMoney(p.priceUsd, "USD")}` : ""}${p.instalments.length > 1 ? ` in up to ${p.instalments.length} parts` : ""}`;
  if (p.accessType === "payWhatYouCan") return `From ${formatMoney(p.minimumAmountNgn ?? 0)}`;
  return ACCESS_TYPE_LABELS[p.accessType].label;
}

export default function ProgrammePricingCard({ row }: { row: Row }) {
  const save = useMutation(api.academics.pricing.savePricing);
  const [d, setD] = useState<Draft>(() => draftOf(row.pricing));
  const [open, setOpen] = useState(false);
  const set = <K extends keyof Draft>(k: K, value: Draft[K]) => setD((x) => ({ ...x, [k]: value }));
  const saving = useAction((pricing: Pricing) => save({ programmeId: row._id, pricing }).then(() => setOpen(false)), "Pricing saved");
  const submit = () => {
    const pricing = toPricing(d);
    if (typeof pricing === "string") return toast.error(pricing);
    void saving.run(pricing);
  };
  const paid = d.accessType === "paid";
  const chargeable = paid || d.accessType === "payWhatYouCan";

  return (
    <div className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-lg font-semibold">{row.title}</h3>
            {!row.isPublished && <Badge variant="secondary">Not published</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{summary(row.pricing)} · {row.pricing.durationWeeks} weeks</p>
        </div>
        <Button size="sm" variant={open ? "ghost" : "secondary"} onClick={() => { setD(draftOf(row.pricing)); setOpen((o) => !o); }}>
          {open ? "Cancel" : "Edit pricing"}
        </Button>
      </div>

      {open && (
        <form className="space-y-5 border-t pt-5" onSubmit={(e) => { e.preventDefault(); submit(); }}>
          <div role="radiogroup" aria-label="Access type" className="grid grid-cols-2 gap-2 lg:grid-cols-4">
            {ACCESS_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                role="radio"
                aria-checked={d.accessType === t}
                onClick={() => set("accessType", t)}
                className={cn("cursor-pointer rounded-xl border p-3 text-left transition-colors", d.accessType === t ? "border-primary bg-primary/10" : "hover:bg-muted")}
              >
                <span className="block text-sm font-semibold">{ACCESS_TYPE_LABELS[t].label}</span>
                <span className="block text-xs text-muted-foreground">{ACCESS_TYPE_LABELS[t].hint}</span>
              </button>
            ))}
          </div>

          {chargeable && (
            <div className="grid gap-4 sm:grid-cols-2">
              {paid ? (
                <Field label="Price in naira (₦)"><Input inputMode="decimal" placeholder="20000" value={d.priceNgn} onChange={(e) => set("priceNgn", e.target.value)} /></Field>
              ) : (
                <Field label="Lowest amount (₦)"><Input inputMode="decimal" placeholder="2000" value={d.minimum} onChange={(e) => set("minimum", e.target.value)} /></Field>
              )}
              <Field label={paid ? "Price in dollars ($)" : "Lowest amount in dollars ($)"} hint="Optional, for students abroad.">
                <Input inputMode="decimal" placeholder="15" value={d.priceUsd} onChange={(e) => set("priceUsd", e.target.value)} />
              </Field>
              {paid && (
                <>
                  <Field label="Campus Pass member discount (%)" hint="Optional.">
                    <Input inputMode="numeric" placeholder="20" value={d.passDiscount} onChange={(e) => set("passDiscount", e.target.value)} />
                  </Field>
                  <Field label="Early-bird price (₦)" hint="Optional. Leave empty for none.">
                    <Input inputMode="decimal" placeholder="15000" value={d.earlyBird} onChange={(e) => set("earlyBird", e.target.value)} />
                  </Field>
                  {d.earlyBird.trim() && (
                    <Field label="Early bird ends on"><Input type="date" value={d.earlyBirdEnds} onChange={(e) => set("earlyBirdEnds", e.target.value)} /></Field>
                  )}
                </>
              )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            {chargeable && (
              <>
                <Field label="When students pay">
                  <Select value={d.paymentTiming} onValueChange={(v) => set("paymentTiming", v === "withApplication" ? "withApplication" : "afterApproval")}>
                    <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="afterApproval">After admission is approved (recommended)</SelectItem>
                      <SelectItem value="withApplication">With the application</SelectItem>
                    </SelectContent>
                  </Select>
                </Field>
                <Field label="Days to pay after approval" hint="The seat is released if unpaid by then.">
                  <Input inputMode="numeric" value={d.deadline} onChange={(e) => set("deadline", e.target.value)} />
                </Field>
              </>
            )}
            <Field label="Programme length (weeks)" hint="13 weeks is 3 months. Each cohort can change it.">
              <Input inputMode="numeric" value={d.weeks} onChange={(e) => set("weeks", e.target.value)} />
            </Field>
          </div>

          {paid && (
            <div className="space-y-3 rounded-xl bg-muted/50 p-4">
              <label className="flex cursor-pointer items-center justify-between gap-3 text-sm">
                <span>
                  <span className="font-medium">Let students pay in parts</span>
                  <span className="block text-xs text-muted-foreground">Up to 3 equal parts. Lessons pause if a part is overdue past its grace days.</span>
                </span>
                <Switch
                  checked={d.parts.length > 1}
                  onCheckedChange={(on) => set("parts", on ? [d.parts[0], { due: "37", grace: "3" }] : d.parts.slice(0, 1))}
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between gap-3 border-t pt-3 text-sm">
                <span>
                  <span className="font-medium">Students who repeat the classes pay again</span>
                  <span className="block text-xs text-muted-foreground">Off: a student who did not pass and already paid repeats with a later intake for free. On: they pay the fee again.</span>
                </span>
                <Switch checked={d.repeatPays} onCheckedChange={(on) => set("repeatPays", on)} aria-label="Students who repeat pay again" />
              </label>
              {d.parts.length > 1 && (
                <div className="space-y-2">
                  {d.parts.map((p, i) => (
                    <div key={i} className="grid grid-cols-[auto_1fr_1fr] items-end gap-2">
                      <span className="pb-2 text-sm font-medium">Part {i + 1}</span>
                      <Field label="Due after (days)">
                        <Input inputMode="numeric" value={p.due} onChange={(e) => set("parts", d.parts.map((x, j) => (j === i ? { ...x, due: e.target.value } : x)))} />
                      </Field>
                      <Field label="Grace days">
                        <Input inputMode="numeric" value={p.grace} onChange={(e) => set("parts", d.parts.map((x, j) => (j === i ? { ...x, grace: e.target.value } : x)))} />
                      </Field>
                    </div>
                  ))}
                  <div className="flex gap-2">
                    {d.parts.length < 3 && (
                      <Button type="button" size="sm" variant="ghost" onClick={() => set("parts", [...d.parts, { due: String(Number(d.parts[d.parts.length - 1].due || 0) + 30), grace: "3" }])}>Add a part</Button>
                    )}
                    <Button type="button" size="sm" variant="ghost" onClick={() => set("parts", d.parts.slice(0, -1))}>Remove last part</Button>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end">
            <Button type="submit" disabled={saving.pending}>Save pricing</Button>
          </div>
        </form>
      )}
    </div>
  );
}
