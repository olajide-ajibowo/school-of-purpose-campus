import { z } from "zod";
import { AGREEMENTS, isEmail, isPhone } from "@/convex/lib/admission.ts";

export { AGREEMENTS, GUARDIAN_CONSENT_TEXT, HOW_HEARD } from "@/convex/lib/admission.ts";

const phone = (label: string) => z.string().trim().min(1, `Enter your ${label}`).refine(isPhone, `Enter a valid ${label}, e.g. +234 801 234 5678`);

export const admissionSchema = z.object({
  fullName: z.string().trim().min(2, "Enter your full name").max(80),
  email: z.string().trim().min(1, "Enter your email").refine(isEmail, "Enter a valid email address"),
  phone: phone("phone number"),
  whatsapp: phone("WhatsApp number"),
  country: z.string().trim().min(2, "Enter your country").max(60),
  occupation: z.string().max(80),
  church: z.string().max(120),
  howHeard: z.string(),
  otherInfo: z.string().max(2000, "Please keep this under 2000 characters"),
  agreements: z.array(z.string()).refine((keys) => AGREEMENTS.every((a) => keys.includes(a.key)), "Tick every agreement to continue"),
  age: z.string().refine((a): boolean => a === "adult" || a === "minor", "Tell us whether you are 18 or older"),
  guardianName: z.string().max(80),
  guardianPhone: z.string(),
  guardianEmail: z.string(),
  guardianConsent: z.boolean(),
}).superRefine((d, ctx) => {
  // NDPA 2023 s.31: under 18s apply with a parent or guardian's consent.
  if (d.age !== "minor") return;
  if (d.guardianName.trim().length < 2) ctx.addIssue({ code: "custom", path: ["guardianName"], message: "Enter your parent or guardian's full name" });
  if (!isPhone(d.guardianPhone)) ctx.addIssue({ code: "custom", path: ["guardianPhone"], message: "Enter a valid phone number, e.g. +234 801 234 5678" });
  if (d.guardianEmail.trim() && !isEmail(d.guardianEmail)) ctx.addIssue({ code: "custom", path: ["guardianEmail"], message: "Enter a valid email address" });
  if (!d.guardianConsent) ctx.addIssue({ code: "custom", path: ["guardianConsent"], message: "Your parent or guardian must tick this to continue" });
});

export type AdmissionValues = z.infer<typeof admissionSchema>;

export const EMPTY_ADMISSION: AdmissionValues = {
  fullName: "", email: "", phone: "", whatsapp: "", country: "",
  occupation: "", church: "", howHeard: "", otherInfo: "", agreements: [],
  age: "", guardianName: "", guardianPhone: "", guardianEmail: "", guardianConsent: false,
};
