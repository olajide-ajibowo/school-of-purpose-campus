import { useState } from "react";
import { useMutation } from "convex/react";
import { Award } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { formatMoney, parseMoney } from "@/convex/lib/pricing.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { toast } from "sonner";

type Fee = { ngn: number; usd: number };
const major = (minor: number) => (minor ? String(minor / 100) : "");

// The certificate's own price, separate from the classes. The classes can be free while the certificate is not.
export default function CertificateFeeCard({ programmeId, title, fee }: { programmeId: Id<"programmes">; title: string; fee: Fee }) {
  const save = useMutation(api.academics.pricing.setCertificateFee);
  const [ngn, setNgn] = useState(major(fee.ngn));
  const [usd, setUsd] = useState(major(fee.usd));
  const { run, pending } = useAction(async () => {
    const n = ngn.trim() ? parseMoney(ngn) : 0;
    const u = usd.trim() ? parseMoney(usd) : 0;
    if (n === null || u === null) { toast.error("Enter plain amounts, like 5000 or 5."); return; }
    await save({ programmeId, ngn: n, usd: u });
  }, "Certificate price saved");
  const free = !fee.ngn && !fee.usd;
  return (
    <div className="space-y-3 rounded-2xl border bg-card p-4">
      <div className="flex items-start gap-3">
        <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-accent/20 text-primary"><Award className="size-4" /></span>
        <div>
          <p className="font-semibold">Certificate price · {title}</p>
          <p className="text-sm text-muted-foreground">
            {free ? "The certificate is free now." : `Now ${formatMoney(fee.ngn, "NGN")}${fee.usd ? ` in Nigeria, ${formatMoney(fee.usd, "USD")} abroad` : ""}.`} Students pay this once they finish the programme, and the certificate is issued as soon as payment clears. Leave both empty to make it free.
          </p>
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div className="space-y-1.5"><Label htmlFor={`cf-ngn-${programmeId}`}>Price in Nigeria (₦)</Label><Input id={`cf-ngn-${programmeId}`} inputMode="decimal" value={ngn} onChange={(e) => setNgn(e.target.value)} placeholder="5000" /></div>
        <div className="space-y-1.5"><Label htmlFor={`cf-usd-${programmeId}`}>Price outside Nigeria ($)</Label><Input id={`cf-usd-${programmeId}`} inputMode="decimal" value={usd} onChange={(e) => setUsd(e.target.value)} placeholder="5" /></div>
        <Button disabled={pending} onClick={() => void run()}>Save price</Button>
      </div>
    </div>
  );
}
