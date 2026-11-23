// Shared by the admission form and the backend so the wording students agree to is the same everywhere.
export const AGREEMENTS = [
  {
    key: "rules",
    title: "Lecture rules",
    text: "I will follow the lecture rules: join on time, stay attentive, and treat lecturers and classmates with respect.",
  },
  {
    key: "attendance",
    title: "Full attendance",
    text: "I will attend all lectures and complete all class work and assignments.",
  },
  {
    key: "screening",
    title: "3-month screening",
    text: "I understand the first 3 months are a screening period, and my place may be reviewed at the end of it.",
  },
  {
    key: "privacy",
    title: "Use of my personal data",
    text: "I consent to the School using the details on this form, including my phone, WhatsApp, occupation and any church details I give, to process my admission and contact me, as set out in the Privacy Policy. I can withdraw this at any time.",
  },
] as const;

// NDPA 2023 s.31: an applicant under 18 needs a parent or legal guardian's consent.
export const GUARDIAN_CONSENT_TEXT =
  "I am the applicant's parent or legal guardian. I agree to their application and consent to the School using their details, and mine, as set out in the Privacy Policy.";

export type AgreementKey = (typeof AGREEMENTS)[number]["key"];

export const HOW_HEARD = ["Friend or family", "Church", "Social media", "Event or conference", "Search engine", "Other"] as const;

const PHONE = /^\+?[0-9][0-9\s\-()]{6,19}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const isPhone = (s: string) => PHONE.test(s.trim()) && s.replace(/\D/g, "").length >= 7;
export const isEmail = (s: string) => EMAIL.test(s.trim());

export const hasAllAgreements = (keys: readonly string[]) => AGREEMENTS.every((a) => keys.includes(a.key));
