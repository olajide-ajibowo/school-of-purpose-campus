import { Navigate, NavLink, Outlet, useLocation, useSearchParams } from "react-router-dom";
import { Radio,
  BookOpen,
  CalendarDays,
  GraduationCap,
  TrendingUp,
  Landmark,
  LayoutDashboard,
  PenLine,
  ShieldCheck,
  Bell,
  ClipboardCheck,
  Library,
  Sparkles,
  CircleHelp,
  MessageCircle,
  MessagesSquare,
  type LucideIcon,
} from "lucide-react";
import { motion } from "motion/react";
import { Suspense, useEffect, useState } from "react";
import { Ellipsis, Settings } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet.tsx";
import { Authenticated, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import Brand from "@/components/brand.tsx";
import RequireAuth from "@/components/require-auth.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import MotionBackdrop from "@/components/motion-backdrop.tsx";
import GlobalSearch from "@/components/global-search.tsx";
import { cn } from "@/lib/utils.ts";
import SkipLink from "@/components/skip-link.tsx";
import WelcomeTour, { ADMITTED_STEPS } from "@/components/welcome-tour.tsx";
import PageFallback from "@/components/page-fallback.tsx";
import ThemeToggle from "@/components/theme-toggle.tsx";

type Group = "Campus life" | "My studies" | "Help and support";
type NavItem = { to: string; label: string; icon: LucideIcon; group: Group };

const NAV: NavItem[] = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard, group: "Campus life" },
  { to: "/campus", label: "Campus", icon: Landmark, group: "Campus life" },
  { to: "/learn", label: "Learn", icon: BookOpen, group: "My studies" },
  { to: "/assessments", label: "Exams", icon: ClipboardCheck, group: "My studies" },
  { to: "/classes", label: "Classes", icon: CalendarDays, group: "My studies" },
  { to: "/square", label: "Square", icon: MessagesSquare, group: "Campus life" },
  { to: "/rooms", label: "Purpose Rooms", icon: Radio, group: "Campus life" },
  { to: "/library", label: "Library", icon: Library, group: "My studies" },
  { to: "/messages", label: "Ask a lecturer", icon: MessageCircle, group: "Help and support" },
  { to: "/bowo", label: "BOWO AI", icon: Sparkles, group: "Campus life" },
  { to: "/blueprint", label: "Blueprint", icon: PenLine, group: "My studies" },
  { to: "/results", label: "Results", icon: GraduationCap, group: "My studies" },
  { to: "/progress", label: "Progress", icon: TrendingUp, group: "My studies" },
  { to: "/help", label: "Help", icon: CircleHelp, group: "Help and support" },
];
const GROUPS: Group[] = ["My studies", "Campus life", "Help and support"];

function BellLink() {
  const count = useQuery(api.notifications.unreadCount, {});
  return (
    <NavLink to="/notifications" aria-label={count ? `Notifications, ${count} unread` : "Notifications"} className="relative flex size-9 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-muted">
      <Bell className="size-5" aria-hidden="true" />
      {count ? <span aria-hidden="true" className="absolute -right-0.5 -top-0.5 flex size-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-accent-foreground">{count > 9 ? "9+" : count}</span> : null}
    </NavLink>
  );
}

function SettingsLink() {
  return (
    <NavLink to="/settings" aria-label="Profile and settings" className="flex size-9 cursor-pointer items-center justify-center rounded-xl text-muted-foreground hover:bg-muted">
      <Settings className="size-5" />
    </NavLink>
  );
}

function useNavItems(): NavItem[] {
  const { isStaff } = useViewer();
  // Staff answer the questions students send, so the same page reads as their inbox.
  const items = NAV.map((i) => (i.to === "/messages" && isStaff ? { ...i, label: "Student questions" } : i));
  return isStaff ? [...items, { to: "/admin", label: "Staff portal", icon: ShieldCheck, group: "Help and support" }] : items;
}

function DesktopNav() {
  const items = useNavItems();
  return (
    <>
      {items.map(({ to, label, icon: Icon }) => (
        <NavLink
          key={to}
          to={to}
          className={({ isActive }) =>
            cn(
              "flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl px-2 py-2 text-sm font-medium transition-colors",
              isActive ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted hover:text-foreground",
            )
          }
        >
          <Icon className="size-4" />
          {label}
        </NavLink>
      ))}
    </>
  );
}

const PRIMARY = ["/dashboard", "/learn", "/classes", "/library"];

// Mobile: four primary tabs plus a "More" sheet, so nothing is squeezed or scrolls sideways.
function MobileNav() {
  const items = useNavItems();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [typing, setTyping] = useState(false);
  const primary = items.filter((i) => PRIMARY.includes(i.to));
  const more = items.filter((i) => !PRIMARY.includes(i.to) && i.to !== "/bowo");
  const moreActive = more.some((i) => pathname.startsWith(i.to));

  // Hide the bar while the on-screen keyboard is likely open so it never covers form fields.
  useEffect(() => {
    const isField = (t: EventTarget | null) =>
      t instanceof HTMLElement && ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName);
    const on = (e: FocusEvent) => setTyping(isField(e.target));
    const off = () => setTyping(false);
    document.addEventListener("focusin", on);
    document.addEventListener("focusout", off);
    return () => {
      document.removeEventListener("focusin", on);
      document.removeEventListener("focusout", off);
    };
  }, []);

  const tab = "flex min-h-14 flex-1 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-lg py-2 text-[11px] font-medium outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring";
  return (
    <>
      <nav
        aria-label="Main"
        className={cn(
          "fixed inset-x-0 bottom-0 z-30 border-t bg-card/95 pb-[env(safe-area-inset-bottom)] text-foreground backdrop-blur-xl min-[1700px]:hidden",
          typing && "hidden",
        )}
      >
        <div className="mx-auto flex max-w-md items-stretch">
          {primary.flatMap(({ to, label, icon: Icon }, i) => [
            ...(i === 2 ? [
              <NavLink key="/bowo" to="/bowo" aria-label="BOWO AI" className={({ isActive }) => cn(tab, "relative -mt-5", isActive ? "text-primary" : "text-foreground")}>
                <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-[0_8px_20px_-6px_rgb(80_20_120/0.6)] ring-4 ring-card">
                  <Sparkles className="size-5" />
                </span>
                BOWO
              </NavLink>,
            ] : []),
            <NavLink key={to} to={to} className={({ isActive }) => cn(tab, isActive ? "text-primary" : "text-muted-foreground")}>
              <Icon className="size-5" />
              {label}
            </NavLink>,
          ])}
          <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={() => setOpen(true)} className={cn(tab, moreActive ? "text-primary" : "text-muted-foreground")}>
            <Ellipsis className="size-5" />
            More
          </button>
        </div>
      </nav>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="bottom" className="rounded-t-3xl pb-[calc(1rem+env(safe-area-inset-bottom))]">
          <SheetHeader><SheetTitle>More of the campus</SheetTitle></SheetHeader>
          <div className="space-y-4 px-4 pb-2">
            {GROUPS.map((g) => {
              const inGroup = more.filter((i) => i.group === g);
              if (inGroup.length === 0) return null;
              return (
                <section key={g} aria-label={g}>
                  <p className="mb-2 text-sm font-semibold text-muted-foreground">{g}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {inGroup.map(({ to, label, icon: Icon }) => (
                      <NavLink
                        key={to}
                        to={to}
                        onClick={() => setOpen(false)}
                        className={({ isActive }) =>
                          cn("flex cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-3 text-center text-xs font-medium outline-none transition-colors hover:bg-muted focus-visible:ring-2 focus-visible:ring-ring", isActive ? "border-primary bg-primary/10 text-primary" : "text-foreground")
                        }
                      >
                        <Icon className="size-5" />
                        {label}
                      </NavLink>
                    ))}
                  </div>
                </section>
              );
            })}
          </div>
        </SheetContent>
      </Sheet>
    </>
  );
}

// Sends signed-in people who have not finished onboarding to the welcome flow.
function OnboardingGate({ children }: { children: React.ReactNode }) {
  const { viewer } = useViewer();
  const { pathname } = useLocation();
  if (viewer && !viewer.onboardedAt && pathname !== "/welcome") return <Navigate to="/welcome" replace />;
  return <>{children}</>;
}

// Shows the welcome tour once after onboarding, and again whenever a page links here with ?tour=1.
function TourGate() {
  const { viewer } = useViewer();
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const [closed, setClosed] = useState(false);
  const replay = params.get("tour") === "1";
  const firstTime = !!viewer?.onboardedAt && !viewer.tourSeenAt && pathname !== "/welcome" && !closed;
  const close = () => {
    setClosed(true);
    if (replay) {
      params.delete("tour");
      setParams(params, { replace: true });
    }
  };
  // Once admitted (an active place), students get a short tour of Learn, the Lecture Hall and the Blueprint.
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, viewer && !viewer.admittedTourSeenAt ? {} : "skip");
  const [admittedClosed, setAdmittedClosed] = useState(false);
  const admitted = !!enrolments && enrolments.some((e) => e.enrolment.status === "active");
  const showAdmitted = !replay && !firstTime && admitted && !viewer?.admittedTourSeenAt && !["lecturer", "admin", "owner"].includes(viewer?.role ?? "") && pathname !== "/welcome" && !admittedClosed;
  return (
    <>
      <WelcomeTour open={replay || firstTime} onClose={close} />
      <WelcomeTour kind="admitted" steps={ADMITTED_STEPS} open={showAdmitted} onClose={() => setAdmittedClosed(true)} />
    </>
  );
}

// Pages inside the campus shell that visitors and search engines can read before signing in.
const PUBLIC_PATHS = ["/admissions"];

export default function AppLayout() {
  const { pathname } = useLocation();
  const page = <OnboardingGate><Suspense fallback={<PageFallback />}><Outlet /></Suspense></OnboardingGate>;
  return (
    <div className="relative isolate min-h-dvh overflow-x-clip bg-[radial-gradient(ellipse_at_top,oklch(0.55_0.17_305/0.12),transparent_60%)]">
      <SkipLink />
      <div className="pointer-events-none fixed inset-0 -z-10" aria-hidden="true"><MotionBackdrop dense={false} className="opacity-60" /></div>
      <header className="sticky top-0 z-30 border-b bg-background/80 text-foreground backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-[96rem] items-center justify-between gap-2 px-4">
          <Brand compact className="min-w-0 flex-1 min-[1700px]:flex-none" />
          <nav aria-label="Main" className="hidden items-center gap-1 min-[1700px]:flex">
            <Authenticated>
              <DesktopNav />
            </Authenticated>
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {/* On phones the switch lives in Settings, so the school name stays readable. */}
            <ThemeToggle className="hidden sm:inline-flex" />
            <Authenticated>
              <GlobalSearch />
              <BellLink />
              <SettingsLink />
            </Authenticated>
            <SignInButton variant="secondary" size="sm" className="max-sm:px-2.5 max-sm:[&>span]:sr-only" />
          </div>
        </div>
      </header>
      <main id="main-content" tabIndex={-1} className="mx-auto outline-none max-w-6xl px-4 py-8 pb-[calc(6rem+env(safe-area-inset-bottom))] min-[1700px]:pb-12">
        {PUBLIC_PATHS.includes(pathname) ? (
          page
        ) : (
          <RequireAuth>
            {/* Keyed by route so every page fades in smoothly. */}
            <motion.div
              key={pathname}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.15, ease: "easeOut" }}
            >
              {page}
            </motion.div>
          </RequireAuth>
        )}
      </main>
      <Authenticated>
        <MobileNav />
        <TourGate />
      </Authenticated>
    </div>
  );
}
