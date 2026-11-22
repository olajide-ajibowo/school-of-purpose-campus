import { useQuery, useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { useFields } from "../_lib/use-fields.ts";

type Contact = { email: string; phone: string; whatsapp: string; address: string; rcNumber: string };

const FIELDS: { key: keyof Contact; label: string; placeholder: string; type?: string }[] = [
  { key: "email", label: "School email", placeholder: "admissions@schoolofpurposeglobal.com", type: "email" },
  { key: "whatsapp", label: "WhatsApp number", placeholder: "+234 801 234 5678" },
  { key: "phone", label: "Phone number", placeholder: "+234 801 234 5678" },
  { key: "rcNumber", label: "RC number", placeholder: "1234567" },
];

function Form({ initial }: { initial: Contact }) {
  const save = useMutation(api.settings.saveContact);
  const f = useFields(initial);
  const { run, pending } = useAction(() => save(f.values), "School details saved");
  return (
    <form
      className="space-y-4 rounded-2xl border bg-card p-5 shadow-sm"
      onSubmit={(e) => {
        e.preventDefault();
        void run();
      }}
    >
      <div>
        <h3 className="text-lg font-semibold">Contact details</h3>
        <p className="text-sm text-muted-foreground">Shown on the Contact page and at the bottom of every public page. Leave a box empty to hide it.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        {FIELDS.map((x) => (
          <div key={x.key} className="space-y-1.5">
            <Label htmlFor={`school-${x.key}`}>{x.label}</Label>
            <Input id={`school-${x.key}`} type={x.type ?? "text"} placeholder={x.placeholder} value={f.values[x.key]} onChange={f.set(x.key)} />
          </div>
        ))}
        <div className="space-y-1.5 sm:col-span-2">
          <Label htmlFor="school-address">Address</Label>
          <Textarea id="school-address" rows={2} placeholder="12 Purpose Avenue, Lekki, Lagos, Nigeria" value={f.values.address} onChange={f.set("address")} />
        </div>
      </div>
      <Button type="submit" disabled={pending}>Save details</Button>
    </form>
  );
}

export default function SchoolTab() {
  const contact = useQuery(api.settings.contact, {});
  if (!contact) return <Skeleton className="h-72 w-full" />;
  return <Form initial={contact} />;
}
