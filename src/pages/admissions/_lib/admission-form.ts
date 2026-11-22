import { z } from "zod";
import { AGREEMENTS, isEmail, isPhone } from "@/convex/lib/admission.ts";

export { AGREEMENTS, HOW_HEARD } from "@/convex/lib/admission.ts";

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
});

export type AdmissionValues = z.infer<typeof admissionSchema>;

export const EMPTY_ADMISSION: AdmissionValues = {
  fullName: "", email: "", phone: "", whatsapp: "", country: "",
  occupation: "", church: "", howHeard: "", otherInfo: "", agreements: [],
};
