import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion.tsx";
import { Button } from "@/components/ui/button.tsx";
import type { SectionId } from "../_lib/sections.ts";

type Topic = {
  id: string;
  title: string;
  summary: string;
  steps: string[];
  tip?: string;
  open?: { tab: SectionId; label: string };
  adminOnly?: boolean;
};

// Plain-language how-tos for the jobs staff do most. Keep the wording in step with the button
// labels on each screen so staff can follow along.
const TOPICS: Topic[] = [
  {
    id: "admit",
    title: "Admit a new student",
    summary: "Two stages: provisional admission after the form, then final admission after the interview.",
    steps: [
      "Open Admissions. New forms are under Submitted.",
      "Read the form, then press Give provisional admission. The applicant gets an email and a notice with a link to book their interview.",
      "After the interview, open the same card and press Interview done: give final admission. The student gets their admission letter by email and can download it from the campus.",
      "For a paid programme, the student pays before their lessons open (see Bank transfers below).",
    ],
    tip: "Every letter has a code that anyone can check on the Verify page.",
    open: { tab: "admissions", label: "Open Admissions" },
    adminOnly: true,
  },
  {
    id: "decline",
    title: "Decline or withdraw an admission",
    summary: "Decline a form or a provisional admission; withdraw a final admission.",
    steps: [
      "To decline, press Decline on the card (or Decline after interview). Add a short reason: it goes in the email to the applicant.",
      "To withdraw someone who already has final admission, press Withdraw on their card and give a reason. Their letter stops being valid and their place in the class closes.",
      "Declined and withdrawn applicants can apply again from their Admissions page. A reapplication shows a Reapplied badge.",
    ],
    open: { tab: "admissions", label: "Open Admissions" },
    adminOnly: true,
  },
  {
    id: "class",
    title: "Schedule a class with a Zoom link",
    summary: "Each live class has a time, a length and a Zoom link.",
    steps: [
      "Open Live classes and press Schedule class.",
      "Choose the cohort, the date and time and how long it runs, then paste the Zoom link.",
      "Students see the class in their Lecture Hall. The Join button opens 15 minutes before the start.",
      "After the class, add the recording link on the class page so students who missed it can watch.",
    ],
    open: { tab: "sessions", label: "Open Live classes" },
    adminOnly: true,
  },
  {
    id: "register",
    title: "Take the register",
    summary: "The campus notes who pressed Join. You or a class rep confirm it.",
    steps: [
      "Open the class from the Lecture Hall and go to the Register.",
      "Students who joined from 15 minutes before the start show as present, or late if they joined more than 15 minutes after the start. These are suggestions, shown with a dashed outline.",
      "Change anyone by tapping their status. After the class, press Confirm everyone who joined, and tick Mark the rest absent if you want.",
      "To let a student take the register, choose them under Class reps and press Appoint. Class reps can mark present, late or absent for their own class.",
    ],
    tip: "Someone who joined Zoom without pressing Join on the campus will not be noted. Mark them by hand.",
  },
  {
    id: "programme",
    title: "Add a programme and set its price",
    summary: "The School of Purpose programme is free. Specialised programmes can charge a fee.",
    steps: [
      "Open Programmes and press New programme. Choose Free or Paid, give the title, description and length, and for a paid one the price in naira.",
      "Add the courses and lessons in Curriculum, then switch on Published when it is ready.",
      "Open a cohort for it in Cohorts so people can apply.",
      "In Pricing and access you can add a dollar price, an early-bird price, payment in parts, and whether students who repeat pay again.",
    ],
    open: { tab: "programmes", label: "Open Programmes" },
    adminOnly: true,
  },
  {
    id: "certificate-fee",
    title: "Set or change a certificate price",
    summary: "The classes can be free while the certificate has a fee. The School of Purpose certificate is ₦5,000 in Nigeria and $5 abroad.",
    steps: [
      "Open Pricing and access. Under each programme there is a Certificate price box.",
      "Enter the naira price for Nigeria and the dollar price for everyone else, then press Save price. Leave both empty to make the certificate free.",
      "Students see the new price at once. Visitors abroad also see a rough figure in their own currency.",
      "When a student pays, their certificate is issued straight away. If someone pays by bank transfer, issue the certificate yourself from their record.",
      "Upload the signature and company stamp printed on certificates in School details.",
    ],
    open: { tab: "pricing", label: "Open Pricing and access" },
    adminOnly: true,
  },
  {
    id: "transfer",
    title: "Bank transfers: grant access",
    summary: "Until online card payment is switched on, students pay by bank transfer.",
    steps: [
      "Check that the money has arrived in the school account.",
      "Open Pricing and access, find the student in Grant access and press Grant access. Their lessons open straight away.",
      "Put the payment reference in Note for the record so the record is clear later.",
    ],
    open: { tab: "pricing", label: "Open Pricing and access" },
    adminOnly: true,
  },
  {
    id: "repeat",
    title: "Students who ask to repeat the classes",
    summary: "A student who did not pass an exam can join a later intake instead of only retaking the exam.",
    steps: [
      "Repeat requests arrive in Admissions with a Repeating badge.",
      "Press Approve: repeat the classes. The student moves to the new cohort, keeps their finished lessons and gets a fresh set of exam attempts.",
      "On a paid programme they repeat free if they had paid, unless the programme is set so repeaters pay again.",
    ],
    open: { tab: "admissions", label: "Open Admissions" },
    adminOnly: true,
  },
  {
    id: "handbook",
    title: "Upload the student handbook",
    summary: "Students read and download it once they have final admission.",
    steps: [
      "Open School details and find Student handbook.",
      "Leave Tell students who already have final admission switched on if you want them notified, then upload the PDF.",
      "To change it later, upload the new PDF: it replaces the old one.",
    ],
    open: { tab: "school", label: "Open School details" },
    adminOnly: true,
  },
  {
    id: "grading",
    title: "Mark exams and assignments",
    summary: "Multiple-choice answers mark themselves. Written answers wait for you.",
    steps: [
      "Open Grading to see answers waiting for a mark.",
      "Give a score and a short comment. The student is told when their result is ready.",
    ],
    open: { tab: "grading", label: "Open Grading" },
  },
  {
    id: "email",
    title: "The school email",
    summary: "hello@schoolofpurposeglobal.com is the official address.",
    steps: [
      "Every email the campus sends comes from School of Purpose, and replies go to hello@.",
      "Read and answer it in Hostinger webmail at mail.hostinger.com.",
    ],
  },
];

export default function GuideTab({ isAdmin, onOpen }: { isAdmin: boolean; onOpen: (id: SectionId) => void }) {
  const topics = TOPICS.filter((t) => isAdmin || !t.adminOnly);
  return (
    <Accordion type="single" collapsible defaultValue={topics[0]?.id} className="rounded-2xl border bg-card px-5">
      {topics.map((t) => (
        <AccordionItem key={t.id} value={t.id}>
          <AccordionTrigger className="text-base">
            <span className="text-left">
              <span className="block font-semibold">{t.title}</span>
              <span className="block text-sm font-normal text-muted-foreground">{t.summary}</span>
            </span>
          </AccordionTrigger>
          <AccordionContent className="space-y-4">
            <ol className="list-decimal space-y-2 pl-5 text-sm leading-relaxed">
              {t.steps.map((s) => <li key={s}>{s}</li>)}
            </ol>
            {t.tip && <p className="rounded-xl bg-muted/60 p-3 text-sm">{t.tip}</p>}
            {t.open && <Button size="sm" variant="secondary" onClick={() => onOpen(t.open!.tab)}>{t.open.label}</Button>}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
