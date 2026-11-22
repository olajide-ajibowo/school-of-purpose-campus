import { Link, useParams } from "react-router-dom";
import NotFound from "@/pages/NotFound.tsx";
import { POLICIES, POLICY_EFFECTIVE_DATE } from "./_lib/policies.ts";

export default function PolicyPage() {
  const { slug } = useParams();
  const policy = POLICIES.find((p) => p.slug === slug);
  if (!policy) return <NotFound />;
  return (
    <article className="mx-auto max-w-3xl space-y-6 px-4 py-12">
      <Link to="/policies" className="text-sm text-primary hover:underline">All policies</Link>
      <h1 className="text-4xl font-semibold">{policy.title}</h1>
      <p className="text-sm text-muted-foreground">Effective date: {policy.effective ?? POLICY_EFFECTIVE_DATE}</p>
      {policy.sections.map((s) => (
        <section key={s.heading} className="space-y-2">
          <h2 className="text-xl font-semibold">{s.heading}</h2>
          {s.body.map((b, i) =>
            typeof b === "string" ? (
              <p key={i} className="text-muted-foreground">{b}</p>
            ) : (
              <ul key={i} className="list-disc space-y-1.5 pl-5 text-muted-foreground marker:text-primary">
                {b.map((item) => <li key={item}>{item}</li>)}
              </ul>
            ),
          )}
        </section>
      ))}
      <p className="text-sm">Need help? <Link to="/contact" className="text-primary underline">Contact the School</Link>.</p>
    </article>
  );
}
