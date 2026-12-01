import { Link } from "react-router-dom";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion.tsx";

type Faq = { q: string; a: string };

const faqs = (summary: string): Faq[] => [
  { q: "Who can apply?", a: "Anyone who wants to discover their purpose. No previous qualification is needed, only a willingness to learn and grow." },
  { q: "Can I apply if I am under 18?", a: "Yes, with your parent or guardian's consent and supervision. The form asks for their name and phone number, and they tick their consent on it. We contact them before your final admission." },
  { q: "What is the programme like?", a: `${summary} The phases are Awaken, Discover, Become and Deploy.` },
  { q: "What is on the form?", a: "Your email, phone and WhatsApp number, plus a few short agreements. If you applied before, one click fills it in." },
  { q: "What happens after I apply?", a: "The admissions team reviews your form. Once approved, your admission letter is emailed to you and you can start learning." },
  { q: "Do I get a certificate?", a: "Yes. When you finish the programme, pass your exams and defend your Prophetic Blueprint, you can get your official certificate for a small fee, currently ₦5,000 in Nigeria or $5 elsewhere. The classes stay free; the fee keeps the school running. Each certificate carries the school seal, a signature and a unique code anyone can verify online." },
  { q: "Are there fees?", a: "Each cohort card shows its fee. Our payments policy explains payment options and refunds." },
];

// Short questions people can tap open, instead of long blocks of text.
export default function AdmissionFaq({ summary }: { summary: string }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold">Quick answers</h2>
      <Accordion type="single" collapsible className="rounded-2xl border border-foreground/10 bg-card px-4 shadow-sm">
        {faqs(summary).map((f) => (
          <AccordionItem key={f.q} value={f.q}>
            <AccordionTrigger className="cursor-pointer text-base hover:no-underline">{f.q}</AccordionTrigger>
            <AccordionContent className="leading-relaxed text-muted-foreground">{f.a}</AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
      <p className="text-center text-sm text-muted-foreground">
        Still unsure? <Link to="/policies/payments" className="font-medium text-primary underline-offset-4 hover:underline">Read the payments policy</Link> or contact the school.
      </p>
    </section>
  );
}
