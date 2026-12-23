import { ChevronDown } from "lucide-react";
import { Suspense } from "react";
import { Link, Outlet } from "react-router-dom";
import PageFallback from "@/components/page-fallback.tsx";
import ThemeToggle from "@/components/theme-toggle.tsx";
import { Authenticated, Unauthenticated, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import ContactDetails from "@/components/contact-details.tsx";
import Brand from "@/components/brand.tsx";
import SkipLink from "@/components/skip-link.tsx";
import { Button } from "@/components/ui/button.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { POLICY_LIST } from "@/pages/policies/_lib/policies.ts";

const LINKS = [
  { to: "/admissions", label: "Explore Programmes" },
  { to: "/about", label: "About" },
  { to: "/help", label: "Help" },
];

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-30 border-b bg-background/85 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
        <Brand compact className="min-w-0 flex-1 md:flex-none" />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <Link key={l.to} to={l.to} className="rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-muted hover:text-foreground">{l.label}</Link>
          ))}
        </nav>
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <ThemeToggle />
          <Authenticated>
            <Button asChild size="sm" variant="secondary"><Link to="/dashboard">My campus</Link></Button>
          </Authenticated>
          <Unauthenticated>
            <SignInButton size="sm" variant="ghost" signInText="Sign in" showIcon={false} />
            <SignInButton size="sm" signInText="Create account" showIcon={false} className="hidden sm:inline-flex" />
          </Unauthenticated>
        </div>
      </div>
      <nav aria-label="Main" className="flex justify-center gap-4 border-t px-4 py-2 text-xs font-medium text-muted-foreground md:hidden">
        {LINKS.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
      </nav>
    </header>
  );
}

// Shows the company registration number next to the copyright once an admin adds it.
function FooterRc() {
  const c = useQuery(api.settings.contact, {});
  if (!c?.rcNumber) return null;
  return <> (RC {c.rcNumber.replace(/^RC\s*/i, "")})</>;
}

export function SiteFooter() {
  return (
    <footer className="border-t bg-muted/60 py-10 text-sm text-muted-foreground">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="space-y-2">
          <p className="font-serif text-base font-semibold text-foreground">School of Purpose Global</p>
          <p>Purpose education through a guided virtual learning environment.</p>
        </div>
        <div className="space-y-2">
          <p className="font-semibold text-foreground">Get in touch</p>
          <ContactDetails showRc={false} />
        </div>
        <div className="space-y-2">
          <p className="font-semibold text-foreground">School</p>
          <ul className="space-y-1">
            <li><Link className="hover:underline" to="/about">About</Link></li>
            <li><Link className="hover:underline" to="/purpose-programme">The Purpose Programme</Link></li>
            <li><Link className="hover:underline" to="/discover-your-purpose">How to discover your purpose</Link></li>
            <li><Link className="hover:underline" to="/dope">DOPE gallery</Link></li>
            <li><Link className="hover:underline" to="/help">Help Centre and FAQ</Link></li>
            <li><Link className="hover:underline" to="/contact">Contact us</Link></li>
            <li><Link className="hover:underline" to="/vacancies">Vacancies</Link></li>
            <li><Link className="hover:underline" to="/verify">Verify a certificate</Link></li>
          </ul>
        </div>
        <details className="group space-y-2">
          <summary className="flex w-fit cursor-pointer list-none items-center gap-1.5 font-semibold text-foreground hover:underline [&::-webkit-details-marker]:hidden">
            Policies
            <ChevronDown className="size-4 transition-transform group-open:rotate-180" aria-hidden />
          </summary>
          <ul className="space-y-1 pt-1">
            {POLICY_LIST.map((p) => (
              <li key={p.slug}><Link className="hover:underline" to={`/policies/${p.slug}`}>{p.title}</Link></li>
            ))}
          </ul>
        </details>
      </div>
      <p className="mt-8 px-4 text-center">&copy; {new Date().getFullYear()} The School of Purpose Global Ltd<FooterRc />. All rights reserved.</p>
    </footer>
  );
}

export default function PublicLayout() {
  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip">
      <SkipLink />
      <SiteHeader />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none"><Suspense fallback={<PageFallback />}><Outlet /></Suspense></main>
      <SiteFooter />
    </div>
  );
}
