import { useEffect } from "react";
import { useLocation } from "react-router-dom";

const SITE_URL = "https://schoolofpurposeglobal.com";
const SITE_NAME = "School of Purpose Global";

// shareTitle and image are only used for link previews (WhatsApp, Facebook, X). See tools/page-previews.mjs.
type Meta = { title: string; description: string; shareTitle?: string; image?: string };

const DEFAULT_META: Meta = {
  title: "School of Purpose Global | Discover why you were born",
  description:
    "Not sure where your life is going? Discover your purpose in 13 weeks: free live online classes, real mentors and a written plan for your life. Open to everyone. Join the next cohort.",
};

const ROUTE_META: Record<string, Meta> = {
  "/": DEFAULT_META,
  "/about": {
    title: "About Us",
    description:
      "Purpose discovery starts here. Meet the School of Purpose: our vision, our four-phase journey from Awaken to Deploy, and the founder behind it.",
  },
  "/help": {
    title: "Help Centre",
    description:
      "Answers to common questions about admissions, courses, classes, payments and your School of Purpose account.",
  },
  "/contact": {
    title: "Contact Us",
    description:
      "Get in touch with the School of Purpose team for admissions, support and partnership enquiries.",
  },
  "/verify": {
    title: "Verify a Certificate",
    description:
      "Confirm the authenticity of a School of Purpose certificate by entering its verification code.",
  },
  "/vacancies": {
    title: "Vacancies",
    shareTitle: "Your gift has a seat here.",
    description:
      "Three volunteer seats are open at the School of Purpose: Community, Social Media and Chapel. Find the one with your name on it.",
    image: "/og/vacancies.jpg",
  },
  "/purpose-programme": {
    title: "Purpose Programme: Free Online Purpose Course",
    shareTitle: "The Purpose Programme: free, live, online",
    description:
      "A free online programme to discover your purpose: live Zoom classes on Fridays and Saturdays, real mentors, four phases and a written Purpose Blueprint. Open to everyone.",
  },
  "/discover-your-purpose": {
    title: "How to Discover Your Purpose in 5 Steps",
    shareTitle: "How to discover your purpose",
    description:
      "Not sure where your life is going? Five simple steps, with questions to ask yourself, to discover your purpose and write it down as a plan for your life.",
  },
  "/admissions": {
    title: "Admissions",
    description: "Apply to School of Purpose Global and start your purpose discovery journey. The Purpose Programme is free and open to everyone.",
  },
  "/dope": {
    title: "DOPE: Discovery of Purpose Conference",
    description: "Photos from DOPE, the annual Discovery of Purpose Conference of School of Purpose Global.",
  },
  "/policies": {
    title: "Policies",
    description:
      "Read School of Purpose policies covering privacy, terms, payments, acceptable use, digital resources and donations.",
  },
  "/policies/privacy": {
    title: "Privacy Policy",
    description:
      "How School of Purpose collects, uses and protects your personal information.",
  },
  "/policies/terms": {
    title: "Terms of Service",
    description:
      "The terms that apply when you use the School of Purpose virtual campus.",
  },
  "/policies/payments": {
    title: "Payments Policy",
    description:
      "Details on fees, payments and refunds for School of Purpose programmes and services.",
  },
  "/policies/acceptable-use": {
    title: "Acceptable Use Policy",
    description:
      "The standards of conduct expected from everyone using the School of Purpose campus and community.",
  },
  "/policies/digital-resources": {
    title: "Digital Resources Policy",
    description:
      "Rules for using, sharing and downloading School of Purpose digital learning resources.",
  },
  "/policies/donations": {
    title: "Donations Policy",
    description:
      "How donations to School of Purpose are received, used and acknowledged.",
  },
  "/dashboard": {
    title: "Dashboard",
    description: "Your School of Purpose dashboard: progress, classes and updates.",
  },
  "/campus": {
    title: "Campus",
    description: "Explore the School of Purpose virtual campus, from the chapel to the game centre.",
  },
  "/campus/chapel": {
    title: "Chapel",
    description: "Join worship, devotion and prayer in the School of Purpose chapel.",
  },
  "/campus/games": {
    title: "Game Centre",
    description: "Play games and unwind with other students at the School of Purpose Game Centre.",
  },
  "/learn": {
    title: "Learn",
    description: "Browse and study School of Purpose courses at your own pace.",
  },
  "/classes": {
    title: "Live Classes",
    description: "Join scheduled live classes with School of Purpose teachers.",
  },
  "/assessments": {
    title: "Assessments",
    description: "Take quizzes and exams and track your School of Purpose assessments.",
  },
  "/library": {
    title: "Library",
    description: "Read books and learning resources in the School of Purpose library.",
  },
  "/square": {
    title: "Community Square",
    description: "Connect, share and talk with the School of Purpose community.",
  },
  "/settings": {
    title: "Profile and settings",
    description: "Edit your profile, notifications and account details.",
  },
  "/payments": {
    title: "My payments",
    description: "Your School of Purpose fees, payment history and receipts.",
  },
  "/payments/callback": {
    title: "Payment status",
    description: "Checking your School of Purpose payment.",
  },
  "/notifications": {
    title: "Notifications",
    description: "Your latest School of Purpose notifications and announcements.",
  },
  "/messages": {
    title: "Messages",
    description: "Your private School of Purpose conversations.",
  },
  "/blueprint": {
    title: "Purpose Blueprint",
    description: "Build your personal purpose blueprint with guided reflection.",
  },
  "/results": {
    title: "Results",
    description: "View your School of Purpose grades and results.",
  },
  "/progress": {
    title: "My Progress",
    description: "Your lessons, class attendance, exam scores and next steps in one view.",
  },
  "/welcome": {
    title: "Welcome",
    description: "Welcome to School of Purpose. Get started on your journey.",
  },
  "/admin": {
    title: "Admin",
    description: "School of Purpose administration tools.",
  },
};

function resolveMeta(pathname: string): Meta {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
  const exact = ROUTE_META[path];
  if (exact) return exact;
  if (path.startsWith("/learn/")) return { title: "Course", description: "Study a School of Purpose course: lessons, materials and progress." };
  if (path.startsWith("/classes/")) return { title: "Class Details", description: "Details, schedule and materials for a School of Purpose live class." };
  if (path.startsWith("/assessments/")) return { title: "Assessment Attempt", description: "Complete your School of Purpose assessment." };
  if (path.startsWith("/verify/")) return ROUTE_META["/verify"];
  if (path === "/bowo") return { title: "BOWO AI", description: "Ask BOWO, the School of Purpose AI guide, your questions about purpose and the teachings." };
  if (path === "/bowo/teachings") return { title: "BOWO Teachings", description: "The books and teachings BOWO draws from, to read for yourself." };
  if (path === "/bowo/profile") return { title: "My Discovery Profile", description: "What BOWO has helped you notice about yourself, saved in one place." };
  if (path.startsWith("/campus/chapel/study")) return { title: "Study Bible", description: "Read and study the Bible in the School of Purpose Chapel." };
  if (path.startsWith("/square/tribes/")) return { title: "Tribe", description: "Your tribe in the School of Purpose Community Square." };
  if (path.startsWith("/rooms/")) return { title: "Room", description: "A conversation room in the School of Purpose Community Square." };
  if (path.startsWith("/certificate/")) return { title: "Certificate", description: "A School of Purpose certificate." };
  if (path.startsWith("/admissions/apply/")) return { title: "Apply", description: "Apply to School of Purpose Global." };
  return DEFAULT_META;
}

function setMetaTag(selector: string, attr: "name" | "property", key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement("link");
    el.setAttribute("rel", "canonical");
    document.head.appendChild(el);
  }
  el.setAttribute("href", href);
}

// Central per-route metadata so each page has a unique title and description.
export default function RouteMeta() {
  const { pathname } = useLocation();

  useEffect(() => {
    const meta = resolveMeta(pathname);
    const title = pathname === "/" || meta === DEFAULT_META ? meta.title : `${meta.title} | ${SITE_NAME}`;
    const url = `${SITE_URL}${pathname === "/" ? "" : pathname.replace(/\/+$/, "")}`;
    document.title = title;
    setMetaTag('meta[name="description"]', "name", "description", meta.description);
    setMetaTag('meta[property="og:title"]', "property", "og:title", title);
    setMetaTag('meta[property="og:description"]', "property", "og:description", meta.description);
    setMetaTag('meta[property="og:url"]', "property", "og:url", url);
    setCanonical(url);
  }, [pathname]);

  return null;
}
