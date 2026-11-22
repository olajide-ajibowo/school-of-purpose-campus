import { useQuery } from "convex/react";
import { Building2, Mail, MapPin, MessageCircle, Phone, type LucideIcon } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { cn } from "@/lib/utils.ts";

type Row = { icon: LucideIcon; label: string; value: string; href?: string };

// WhatsApp links need the number with digits only.
const waLink = (n: string) => `https://wa.me/${n.replace(/\D/g, "")}`;

// The school's contact details as a tidy list. Empty fields are simply left out.
export default function ContactDetails({ className, showRc = true }: { className?: string; showRc?: boolean }) {
  const c = useQuery(api.settings.contact, {});
  if (!c) return null;
  const rows: Row[] = [
    { icon: Mail, label: "Email", value: c.email, href: `mailto:${c.email}` },
    ...(c.whatsapp ? [{ icon: MessageCircle, label: "WhatsApp", value: c.whatsapp, href: waLink(c.whatsapp) }] : []),
    ...(c.phone ? [{ icon: Phone, label: "Phone", value: c.phone, href: `tel:${c.phone.replace(/\s/g, "")}` }] : []),
    ...(c.address ? [{ icon: MapPin, label: "Address", value: c.address }] : []),
    ...(showRc && c.rcNumber ? [{ icon: Building2, label: "Registered company", value: `RC ${c.rcNumber.replace(/^RC\s*/i, "")}` }] : []),
  ];
  return (
    <ul className={cn("space-y-2", className)}>
      {rows.map(({ icon: Icon, label, value, href }) => (
        <li key={label} className="flex items-start gap-2.5">
          <Icon className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
          <span className="sr-only">{label}: </span>
          {href ? (
            <a href={href} className="min-w-0 break-words hover:underline" target={href.startsWith("http") ? "_blank" : undefined} rel="noreferrer">{value}</a>
          ) : (
            <span className="min-w-0 break-words">{value}</span>
          )}
        </li>
      ))}
    </ul>
  );
}
