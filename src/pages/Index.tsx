import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { Authenticated, Unauthenticated } from "convex/react";
import {
  ArrowRight,
  Menu,
  BadgeCheck,
  BookOpenText,
  GraduationCap,
  PenLine,
  Users,
  Video,
  type LucideIcon,
} from "lucide-react";
import { SiteFooter } from "@/components/public-layout.tsx";
import SkipLink from "@/components/skip-link.tsx";
import MotionBackdrop from "@/components/motion-backdrop.tsx";
import Brand from "@/components/brand.tsx";
import { Button } from "@/components/ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import ThemeToggle from "@/components/theme-toggle.tsx";
import Testimonials from "./_components/testimonials.tsx";
import BowoOrb from "@/pages/bowo/_components/bowo-orb.tsx";
import { useSiteContent } from "@/lib/site-content.ts";
import AdmissionPopup from "@/components/admission-popup.tsx";


const FEATURE_ICONS: LucideIcon[] = [Video, BookOpenText, PenLine, Users, GraduationCap, BadgeCheck];
const FEATURE_LINKS = ["/classes", "/learn", "/blueprint", "/campus", "/admissions", "/verify"];

function HeroActions({ primary, secondary }: { primary: string; secondary: string }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Authenticated>
        <Button asChild size="lg">
          <Link to="/admissions">{primary}</Link>
        </Button>
      </Authenticated>
      <Unauthenticated>
        <SignInButton size="lg" signInText={primary} showIcon={false} />
      </Unauthenticated>
      <Button asChild size="lg" variant="secondary">
        <a href="#university">{secondary}</a>
      </Button>
    </div>
  );
}

export default function Index() {
  const t = useSiteContent();
  const features = FEATURE_ICONS.map((icon, i) => ({ icon, to: FEATURE_LINKS[i], title: t(`home.feature${i + 1}Title`), text: t(`home.feature${i + 1}Text`) }));
  const banner = t("home.banner").trim();
  const bannerLink = t("home.bannerLink").trim();
  return (
    <div className="min-h-screen">
      <SkipLink />
      <AdmissionPopup />
      {banner && (
        <div className="bg-primary px-4 py-2 text-center text-sm font-medium text-primary-foreground">
          {bannerLink ? <a href={bannerLink} className="underline underline-offset-4">{banner}</a> : banner}
        </div>
      )}
      <main id="main-content" tabIndex={-1} className="outline-none">
      <section className="relative isolate overflow-hidden bg-background text-foreground">
        <img src={t("home.heroImage")} alt="" width={1920} height={1080} className="absolute inset-0 -z-20 size-full object-cover opacity-30" fetchPriority="high" />
        <MotionBackdrop />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-transparent to-background" />
        <header>
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
            <Brand compact />
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <div className="hidden sm:block"><ThemeToggle /></div>
              <Link to="/about" className="hidden px-2 text-sm opacity-80 hover:opacity-100 sm:block">About</Link>
              <Link to="/dope" className="hidden px-2 text-sm opacity-80 hover:opacity-100 sm:block">DOPE</Link>
              <Link to="/admissions" className="hidden px-2 text-sm opacity-80 hover:opacity-100 sm:block">Explore Programmes</Link>
              <DropdownMenu>
                <DropdownMenuTrigger className="grid size-9 place-items-center rounded-full outline-none hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-ring sm:hidden" aria-label="Menu">
                  <Menu className="size-5" />
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-52">
                  <DropdownMenuItem asChild><Link to="/admissions">Explore Programmes</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/about">About</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/dope">DOPE gallery</Link></DropdownMenuItem>
                  <DropdownMenuItem asChild><Link to="/vacancies">Vacancies</Link></DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
              <Authenticated>
                <Button asChild variant="secondary" size="sm">
                  <Link to="/campus">Enter campus</Link>
                </Button>
              </Authenticated>
              <Unauthenticated>
                <SignInButton variant="secondary" size="sm" signInText="Sign in" />
              </Unauthenticated>
            </div>
          </div>
        </header>
        <div className="mx-auto flex min-h-[62vh] max-w-6xl flex-col justify-center gap-8 px-4 py-12 sm:min-h-[78vh] sm:py-16">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="space-y-6"
          >
            <h1 className="font-serif font-bold uppercase leading-[0.95] tracking-tight">
              <span className="block text-balance text-5xl sm:text-7xl lg:text-8xl">{t("home.heroTitle1")}</span>
              <span className="mt-2 block text-4xl sm:text-6xl lg:text-7xl"><motion.span className="inline-block bg-gradient-to-r from-primary via-chart-3 to-chart-2 bg-[length:200%_100%] bg-clip-text text-transparent" animate={{ backgroundPosition: ["0% 0%", "100% 0%", "0% 0%"] }} transition={{ duration: 6, repeat: Infinity, ease: "linear" }}>{t("home.heroTitle2")}</motion.span></span>
            </h1>
            <p className="text-lg font-medium tracking-wide text-muted-foreground sm:text-2xl">
              {t("home.heroSubtitle")}
            </p>
            <HeroActions primary={t("home.heroButton")} secondary={t("home.heroButton2")} />
          </motion.div>
        </div>
      </section>

      <section id="university" className="relative isolate scroll-mt-4 overflow-hidden bg-background py-16 sm:py-20">
        <MotionBackdrop dense={false} className="opacity-60" />
        <div className="mx-auto max-w-6xl space-y-10 px-4">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">The School</p>
            <h2 className="text-balance text-3xl font-semibold sm:text-4xl">{t("home.schoolHeading")}</h2>
            <p className="whitespace-pre-line text-muted-foreground">{t("home.schoolBody")}</p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text, to }, i) => (
              <Link key={title} to={to} className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring">
              <motion.div
                whileHover={{ y: -6 }}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06, duration: 0.5, ease: "easeOut" }}
                className="h-full rounded-2xl border border-foreground/10 bg-card/60 p-6 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2)] backdrop-blur-xl"
              >
                <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                  <Icon className="size-5" />
                </div>
                <h3 className="mb-1 text-lg font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </motion.div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section aria-label="BOWO AI" className="bg-background px-4 pb-16">
        <Link to="/bowo" className="group mx-auto flex max-w-6xl flex-col items-start gap-4 rounded-3xl bg-sidebar p-6 text-sidebar-foreground transition-shadow hover:shadow-xl focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-ring/40 sm:flex-row sm:items-center sm:p-8">
          <span className="shrink-0"><BowoOrb size="md" /></span>
          <div className="flex-1">
            <p className="font-serif text-2xl font-semibold">Not sure where to start? Ask BOWO.</p>
            <p className="mt-1 text-sidebar-foreground/75">Our AI purpose companion listens, asks the right questions, and helps you see what you were born to do. Any time, even at 2am.</p>
          </div>
          <span className="inline-flex shrink-0 items-center gap-2 rounded-full bg-accent px-5 py-3 font-medium text-accent-foreground">Talk to BOWO<ArrowRight className="size-4 transition-transform group-hover:translate-x-1" /></span>
        </Link>
      </section>

      <Testimonials />

      <section className="relative isolate overflow-hidden bg-background py-16">
        <MotionBackdrop className="opacity-70" />
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-4 text-center">
          <h2 className="text-balance text-3xl font-semibold sm:text-4xl">{t("home.ctaHeading")}</h2>
          <p className="whitespace-pre-line text-muted-foreground">{t("home.ctaBody")}</p>
          <Authenticated>
            <Button asChild size="lg"><Link to="/admissions">Go to admissions</Link></Button>
          </Authenticated>
          <Unauthenticated>
            <SignInButton size="lg" signInText="Register or sign in" showIcon={false} />
          </Unauthenticated>
        </div>
      </section>
      </main>

      <SiteFooter />
    </div>
  );
}
