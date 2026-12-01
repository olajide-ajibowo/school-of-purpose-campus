import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import ProgrammePricingCard from "./programme-pricing-card.tsx";
import CertificateFeeCard from "./certificate-fee-card.tsx";
import CouponsPanel from "./coupons-panel.tsx";
import GrantAccessPanel from "./grant-access-panel.tsx";
import PaymentsPanel from "./payments-panel.tsx";
import PlanSettingsPanel from "./plan-settings-panel.tsx";

export default function PricingTab() {
  const rows = useQuery(api.academics.pricing.adminPricing, {});
  const [tab, setTab] = useState("programmes");
  if (rows === undefined) return <div className="space-y-3">{Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>;
  const programmes = rows.map((r) => ({ _id: r._id, title: r.title }));
  return (
    <Tabs value={tab} onValueChange={setTab} className="space-y-4">
      <TabsList className="grid h-auto w-full grid-cols-3 gap-1 sm:inline-flex sm:w-auto">
        <TabsTrigger value="programmes">Programmes</TabsTrigger>
        <TabsTrigger value="coupons">Coupons</TabsTrigger>
        <TabsTrigger value="access">Grant access</TabsTrigger>
        <TabsTrigger value="payments">Payments</TabsTrigger>
        <TabsTrigger value="settings">Pass and rules</TabsTrigger>
      </TabsList>
      <TabsContent value="programmes" className="space-y-4">
        <p className="text-sm text-muted-foreground">
          Choose how students get into each programme. Paid lessons stay locked until Paystack confirms payment or you grant access.
        </p>
        {rows.map((r) => (
          <div key={r._id} className="space-y-3">
            <ProgrammePricingCard row={r} />
            <CertificateFeeCard programmeId={r._id} title={r.title} fee={r.certificateFee} />
          </div>
        ))}
      </TabsContent>
      <TabsContent value="coupons"><CouponsPanel programmes={programmes} /></TabsContent>
      <TabsContent value="access"><GrantAccessPanel programmes={programmes} /></TabsContent>
      <TabsContent value="payments">{tab === "payments" && <PaymentsPanel programmes={programmes} />}</TabsContent>
      <TabsContent value="settings">{tab === "settings" && <PlanSettingsPanel />}</TabsContent>
    </Tabs>
  );
}
