import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { format, parseISO } from "date-fns";
import { Plus, TicketPercent } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { formatMoney, parseMoney } from "@/convex/lib/pricing.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";

type Programme = { _id: Id<"programmes">; title: string };
const EMPTY = { code: "", kind: "percent" as "percent" | "fixed", value: "", maxUses: "", expires: "" };

function CouponForm({ programmes }: { programmes: Programme[] }) {
  const create = useMutation(api.academics.pricing.createCoupon);
  const [f, setF] = useState(EMPTY);
  const [only, setOnly] = useState<Id<"programmes">[]>([]);
  const creating = useAction(create, "Coupon created");

  const submit = async () => {
    const value = f.kind === "percent" ? Number(f.value) : parseMoney(f.value);
    if (!value || value <= 0) return toast.error("Enter a discount above zero.");
    const ok = await creating.run({
      code: f.code,
      kind: f.kind,
      value,
      maxUses: f.maxUses ? Number(f.maxUses) : undefined,
      expiresAt: f.expires ? new Date(`${f.expires}T23:59:59+01:00`).toISOString() : undefined,
      programmeIds: only,
    });
    if (ok) {
      setF(EMPTY);
      setOnly([]);
    }
  };

  return (
    <form className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm" onSubmit={(e) => { e.preventDefault(); void submit(); }}>
      <div>
        <h3 className="text-lg font-semibold">New coupon</h3>
        <p className="text-sm text-muted-foreground">Students type the code at checkout once online payment opens.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-1.5 lg:col-span-2">
          <Label htmlFor="coupon-code">Code</Label>
          <Input id="coupon-code" placeholder="JANUARY20" value={f.code} onChange={(e) => setF({ ...f, code: e.target.value.toUpperCase() })} />
        </div>
        <div className="space-y-1.5">
          <Label>Type</Label>
          <Select value={f.kind} onValueChange={(v) => setF({ ...f, kind: v === "fixed" ? "fixed" : "percent" })}>
            <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="percent">Percentage off</SelectItem>
              <SelectItem value="fixed">Naira off</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="coupon-value">{f.kind === "percent" ? "Percent" : "Amount (₦)"}</Label>
          <Input id="coupon-value" inputMode="decimal" placeholder={f.kind === "percent" ? "20" : "5000"} value={f.value} onChange={(e) => setF({ ...f, value: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="coupon-uses">Usage limit</Label>
          <Input id="coupon-uses" inputMode="numeric" placeholder="No limit" value={f.maxUses} onChange={(e) => setF({ ...f, maxUses: e.target.value })} />
        </div>
        <div className="space-y-1.5 sm:col-span-2 lg:col-span-2">
          <Label htmlFor="coupon-expires">Expires on <span className="font-normal text-muted-foreground">(optional)</span></Label>
          <Input id="coupon-expires" type="date" value={f.expires} onChange={(e) => setF({ ...f, expires: e.target.value })} />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Applies to</Label>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setOnly([])} className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-sm", only.length === 0 ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted")}>
            Every programme
          </button>
          {programmes.map((p) => {
            const on = only.includes(p._id);
            return (
              <button key={p._id} type="button" onClick={() => setOnly(on ? only.filter((x) => x !== p._id) : [...only, p._id])} className={cn("cursor-pointer rounded-full border px-3 py-1.5 text-sm", on ? "border-primary bg-primary/10 text-primary" : "hover:bg-muted")}>
                {p.title}
              </button>
            );
          })}
        </div>
      </div>
      <Button type="submit" disabled={creating.pending}><Plus className="size-4" /> Create coupon</Button>
    </form>
  );
}

export default function CouponsPanel({ programmes }: { programmes: Programme[] }) {
  const coupons = useQuery(api.academics.pricing.listCoupons, {});
  const setActive = useMutation(api.academics.pricing.setCouponActive);
  const names = new Map(programmes.map((p) => [p._id, p.title]));
  return (
    <div className="space-y-4">
      <CouponForm programmes={programmes} />
      {coupons === undefined ? (
        <Skeleton className="h-24 w-full rounded-2xl" />
      ) : coupons.length === 0 ? (
        <Empty className="rounded-2xl border bg-card">
          <EmptyHeader>
            <EmptyMedia variant="icon"><TicketPercent /></EmptyMedia>
            <EmptyTitle>No coupons yet</EmptyTitle>
            <EmptyDescription>Create a code above to offer a discount.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <ul className="divide-y rounded-2xl border bg-card">
          {coupons.map((c) => (
            <li key={c._id} className="flex flex-wrap items-center gap-3 p-4">
              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-sm font-semibold">{c.code}</span>
                  <Badge variant="secondary">{c.kind === "percent" ? `${c.value}% off` : `${formatMoney(c.value)} off`}</Badge>
                </div>
                <p className="text-xs text-muted-foreground">
                  Used {c.uses}{c.maxUses ? ` of ${c.maxUses}` : ""} times
                  {c.expiresAt ? ` · Expires ${format(parseISO(c.expiresAt), "d MMM yyyy")}` : ""}
                  {" · "}{c.programmeIds.length ? c.programmeIds.map((id) => names.get(id) ?? "Removed programme").join(", ") : "Every programme"}
                </p>
              </div>
              <label className="flex cursor-pointer items-center gap-2 text-sm">
                {c.active ? "Active" : "Off"}
                <Switch checked={c.active} onCheckedChange={(on) => setActive({ couponId: c._id, active: on }).catch(() => toast.error("Could not change this coupon"))} />
              </label>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
