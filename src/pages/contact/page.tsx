import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import InfoSections, { type InfoSection } from "@/components/info-sections.tsx";
import Brand from "@/components/brand.tsx";
import ContactDetails from "@/components/contact-details.tsx";
import SkipLink from "@/components/skip-link.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";

const CONTACT_INFO: InfoSection[] = [
  { title: "Admissions questions", body: "Ask about programmes, cohort start dates, available seats and who is eligible to apply. Anyone can apply. Applicants under 18 apply with a parent or guardian's consent and supervision." },
  { title: "Student support", body: "Current students can contact us about course access, live classes, assessments, results, certificates and their student account." },
  { title: "Document verification", body: "If a certificate or Prophetic Blueprint document needs to be confirmed, you can check its code on the verification page, or write to us and we will help." },
  { title: "Response time", body: "Please include your name, a valid email address and as much detail as you can. We read every message and reply as soon as we are able." },
];

export default function ContactPage() {
  const submit = useMutation(api.contact.submit);
  const [f, setF] = useState({ name: "", email: "", subject: "", message: "", website: "" });
  const [sent, setSent] = useState(false);
  const set = (k: keyof typeof f) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setF({ ...f, [k]: e.target.value });
  const send = async () => {
    try {
      await submit(f);
      setSent(true);
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not send your message");
    }
  };
  return (
    <div className="min-h-screen">
      <SkipLink />
      <header className="bg-sidebar text-sidebar-foreground">
        <div className="mx-auto flex h-16 max-w-3xl items-center"><Brand /></div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto max-w-xl space-y-5 px-4 py-12 outline-none">
        <h1 className="text-3xl font-semibold">Contact the school</h1>
        <p className="text-muted-foreground">
          Have a question about the School of Purpose? Reach us directly below, or send a message and a member of the team will get back to you by email.
        </p>
        <ContactDetails className="rounded-2xl border bg-card p-5 text-sm shadow-sm" />
        {sent ? (
          <p className="rounded-2xl border border-foreground/10 bg-card/60 p-6">Thank you. Your message has been received and the school will follow up.</p>
        ) : (
          <form className="space-y-3" onSubmit={(e) => { e.preventDefault(); void send(); }}>
            <Input value={f.name} onChange={set("name")} placeholder="Your name" required />
            <Input type="email" value={f.email} onChange={set("email")} placeholder="Email" required />
            <Input value={f.subject} onChange={set("subject")} placeholder="Subject" />
            <Textarea rows={6} value={f.message} onChange={set("message")} placeholder="How can we help?" required />
            {/* Honeypot: hidden from people, filled in by bots. */}
            <input className="hidden" tabIndex={-1} autoComplete="off" aria-hidden value={f.website} onChange={set("website")} />
            <Button type="submit">Send message</Button>
          </form>
        )}
        <InfoSections heading="How we can help" sections={CONTACT_INFO} />
        <Button asChild variant="link"><Link to="/">Back home</Link></Button>
      </main>
    </div>
  );
}
