export type InfoSection = { title: string; body: string };

// Static, always-rendered explanatory text so thin pages have readable content in the page itself.
export default function InfoSections({ heading, sections }: { heading: string; sections: InfoSection[] }) {
  return (
    <section className="space-y-4 border-t border-foreground/10 pt-6">
      <h2 className="text-2xl font-semibold">{heading}</h2>
      <div className="space-y-4">
        {sections.map((s) => (
          <div key={s.title} className="space-y-1">
            <h3 className="text-lg font-semibold">{s.title}</h3>
            <p className="text-sm leading-relaxed text-muted-foreground">{s.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
