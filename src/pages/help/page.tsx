import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Authenticated } from "convex/react";
import { Compass, Search } from "lucide-react";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion.tsx";
import { ARTICLES } from "./_lib/articles.ts";
import TourVideo from "@/components/tour-video.tsx";
import CampusTourVideo from "@/components/campus-tour-video.tsx";
import JsonLd from "@/components/json-ld.tsx";

const FAQ_SCHEMA = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: ARTICLES.map((a) => ({ "@type": "Question", name: a.question, acceptedAnswer: { "@type": "Answer", text: a.answer } })),
};

export default function HelpPage() {
  const [q, setQ] = useState("");
  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const hits = ARTICLES.filter((a) => !term || `${a.question} ${a.answer} ${a.category}`.toLowerCase().includes(term));
    return [...new Set(hits.map((a) => a.category))].map((c) => ({ category: c, items: hits.filter((a) => a.category === c) }));
  }, [q]);

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-12">
      <JsonLd id="faq" data={FAQ_SCHEMA} />
      <h1 className="text-4xl font-semibold">Help Centre and FAQ</h1>
      <CampusTourVideo />
      <TourVideo compact />
      <Authenticated>
        <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 sm:flex-row sm:items-center">
          <Compass className="size-6 shrink-0 text-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="font-medium">New here, or need a refresher?</p>
            <p className="text-sm text-muted-foreground">Take the one-minute click-through tour of Learn, Classes, Exams, BOWO AI and Results inside the campus.</p>
          </div>
          <Button asChild size="sm"><Link to="/dashboard?tour=1">Replay the tour</Link></Button>
        </div>
      </Authenticated>
      <div className="relative">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
        <Input className="pl-9" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search for help" aria-label="Search help articles" />
      </div>
      {groups.length === 0 && <p className="text-muted-foreground">No articles match. Try different words, or contact us below.</p>}
      {groups.map((g) => (
        <section key={g.category} className="space-y-2">
          <h2 className="text-xl font-semibold">{g.category}</h2>
          <Accordion type="multiple" className="rounded-2xl border bg-card px-4">
            {g.items.map((a) => (
              <AccordionItem key={a.question} value={a.question}>
                <AccordionTrigger className="text-left">{a.question}</AccordionTrigger>
                <AccordionContent className="text-muted-foreground">{a.answer}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </section>
      ))}
      <p className="rounded-2xl border bg-muted/50 p-4 text-sm">Still stuck? <Link to="/contact" className="text-primary underline">Contact the School</Link> and we will follow up.</p>
    </div>
  );
}
