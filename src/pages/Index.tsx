import { Link } from "react-router-dom";
import { motion, useReducedMotion } from "motion/react";
import { Authenticated, Unauthenticated } from "convex/react";
import {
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
import { SignInButton } from "@/components/ui/signin.tsx";
import ThemeToggle from "@/components/theme-toggle.tsx";
import JourneyAscent from "./_components/journey-ascent.tsx";
import Testimonials from "./_components/testimonials.tsx";
import PricingSection from "@/components/pricing-section.tsx";

type Feature = { icon: LucideIcon; title: string; text: string };

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1462536943532-57a629f6cc60?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1600";

const FEATURES: Feature[] = [
  { icon: Video, title: "Live online classes", text: "Learn practically from real lecturers in live online classes. Join on camera or audio-only, from any device." },
  { icon: BookOpenText, title: "Guided programme", text: "Courses, lessons, readings, assignments and assessments in one place." },
  { icon: PenLine, title: "Prophetic Studio", text: "A guided workspace where you build your purpose blueprint." },
  { icon: Users, title: "Campus life", text: "Chapel, hostels, canteen and games that make the school feel alive." },
  { icon: GraduationCap, title: "Lecturer mentorship", text: "Submit your work, receive feedback and grow with guidance." },
  { icon: BadgeCheck, title: "Verifiable certificate", text: "Graduate with a certificate that anyone can verify online." },
];

const LEVELS = [
  { n: "01", name: "Awaken", tagline: "Look Up", text: "Begin the journey of self-discovery and understand what purpose really is." },
  { n: "02", name: "Discover", tagline: "Look Within", text: "Explore your strengths, gifts, experiences and possible assignments." },
  { n: "03", name: "Become", tagline: "Character and Discipline", text: "Develop character, capacity, discipline and the blueprint for purposeful living." },
  { n: "04", name: "Deploy", tagline: "Look Around You", text: "Turn learning into practical assignments, service and real-world impact." },
];

function HeroActions() {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <Authenticated>
        <Button asChild size="lg">
          <Link to="/admissions">Begin Your Journey</Link>
        </Button>
      </Authenticated>
      <Unauthenticated>
        <SignInButton size="lg" signInText="Begin Your Journey" showIcon={false} />
      </Unauthenticated>
      <Button asChild size="lg" variant="secondary">
        <a href="#university">Explore the University</a>
      </Button>
    </div>
  );
}

export default function Index() {
  return (
    <div className="min-h-screen">
      <SkipLink />
      <main id="main-content" tabIndex={-1} className="outline-none">
      <section className="relative isolate overflow-hidden bg-background text-foreground">
        <img src={HERO_IMAGE} alt="" width={1920} height={1080} className="absolute inset-0 -z-20 size-full object-cover opacity-30" fetchPriority="high" />
        <MotionBackdrop />
        <div className="absolute inset-0 -z-10 bg-gradient-to-b from-transparent via-transparent to-background" />
        <header>
          <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4">
            <Brand compact />
            <div className="flex shrink-0 items-center gap-1 sm:gap-2">
              <div className="hidden sm:block"><ThemeToggle /></div>
              <Link to="/about" className="px-2 text-sm opacity-80 hover:opacity-100">About</Link>
              <Link to="/admissions" className="hidden px-2 text-sm opacity-80 hover:opacity-100 sm:block">Explore Programmes</Link>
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
        <div className="mx-auto flex min-h-[78vh] max-w-6xl flex-col justify-center gap-8 px-4 py-16">
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7, ease: "easeOut" }}
            className="space-y-6"
          >
            <h1 className="font-serif font-bold uppercase leading-[0.95] tracking-tight">
              <span className="block text-balance text-5xl sm:text-7xl lg:text-8xl">Purpose Discovery</span>
              <span className="mt-2 block text-4xl sm:text-6xl lg:text-7xl"><motion.span className="inline-block bg-gradient-to-r from-primary via-chart-3 to-chart-2 bg-[length:200%_100%] bg-clip-text text-transparent" animate={{ backgroundPosition: ["0% 0%", "100% 0%", "0% 0%"] }} transition={{ duration: 6, repeat: Infinity, ease: "linear" }}>Starts Here.</motion.span></span>
            </h1>
            <p className="text-lg font-medium tracking-wide text-muted-foreground sm:text-2xl">
              World&apos;s First Virtual Purpose University
            </p>
            <HeroActions />
          </motion.div>
        </div>
      </section>

      <JourneyAscent stages={LEVELS} />

      <section id="university" className="relative isolate scroll-mt-4 overflow-hidden bg-background py-16 sm:py-20">
        <MotionBackdrop dense={false} className="opacity-60" />
        <div className="mx-auto max-w-6xl space-y-10 px-4">
          <div className="max-w-2xl space-y-3">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">The School</p>
            <h2 className="text-balance text-3xl font-semibold sm:text-4xl">A University for discovering your God-given purpose</h2>
            <p className="text-muted-foreground">
              School of Purpose is a virtual campus run by The School of Purpose Global Ltd. Learn, complete
              assignments, receive lecturer feedback and build your blueprint, all in one place.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }, i) => (
              <motion.div
                key={title}
                whileHover={{ y: -6 }}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.06, duration: 0.5, ease: "easeOut" }}
                className="rounded-2xl border border-foreground/10 bg-card/60 p-6 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2)] backdrop-blur-xl"
              >
                <div className="mb-4 flex size-11 items-center justify-center rounded-xl bg-secondary text-primary">
                  <Icon className="size-5" />
                </div>
                <h3 className="mb-1 text-lg font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <Testimonials />

      <section id="pricing" className="relative isolate scroll-mt-4 overflow-hidden bg-background py-16 sm:py-20">
        <div className="mx-auto max-w-6xl space-y-10 px-4">
          <div className="mx-auto max-w-2xl space-y-3 text-center">
            <p className="text-xs font-semibold uppercase tracking-[0.25em] text-primary">Pricing</p>
            <h2 className="text-balance text-3xl font-semibold sm:text-4xl">Start free. Go deeper when you are ready.</h2>
          </div>
          <PricingSection />
        </div>
      </section>

      <section className="relative isolate overflow-hidden bg-background py-16">
        <MotionBackdrop className="opacity-70" />
        <div className="mx-auto flex max-w-3xl flex-col items-center gap-5 px-4 text-center">
          <h2 className="text-balance text-3xl font-semibold sm:text-4xl">Ready to discover your purpose?</h2>
          <p className="text-muted-foreground">Register today and take your first step into the campus.</p>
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
