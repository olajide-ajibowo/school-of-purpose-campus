import { Link } from "react-router-dom";
import { ChevronRight } from "lucide-react";
import { POLICY_LIST } from "./_lib/policies.ts";

export default function PoliciesPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12">
      <h1 className="text-4xl font-semibold">Policy Centre</h1>
      <p className="text-muted-foreground">The rules and promises that apply to everyone using School of Purpose.</p>
      <ul className="divide-y rounded-2xl border bg-card">
        {POLICY_LIST.map((p) => (
          <li key={p.slug}>
            <Link to={`/policies/${p.slug}`} className="flex items-center justify-between gap-3 p-4 hover:bg-muted/50">
              <span><span className="block font-medium">{p.title}</span><span className="text-sm text-muted-foreground">{p.summary}</span></span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
