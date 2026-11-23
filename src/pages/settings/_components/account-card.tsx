import { format } from "date-fns";

type Account = { email?: string; role?: string; _creationTime: number; termsAcceptedAt?: string };

export default function AccountCard({ profile }: { profile: Account }) {
  const rows = [
    { label: "Email", value: profile.email ?? "Not available" },
    { label: "Role", value: profile.role ?? "student" },
    { label: "Member since", value: format(new Date(profile._creationTime), "d MMMM yyyy") },
    ...(profile.termsAcceptedAt ? [{ label: "Terms accepted", value: format(new Date(profile.termsAcceptedAt), "d MMMM yyyy") }] : []),
  ];
  return (
    <section className="space-y-3 rounded-2xl border border-foreground/10 bg-card/60 p-5 backdrop-blur-xl">
      <h2 className="font-semibold">Account</h2>
      <dl className="divide-y text-sm">
        {rows.map((r) => (
          <div key={r.label} className="flex flex-wrap justify-between gap-2 py-2">
            <dt className="text-muted-foreground">{r.label}</dt>
            <dd className="min-w-0 break-all font-medium">{r.value}</dd>
          </div>
        ))}
      </dl>
      <p className="text-xs text-muted-foreground">To change your sign-in email, write to hello@schoolofpurposeglobal.com. Use Sign Out at the top of any page to leave.</p>
    </section>
  );
}
