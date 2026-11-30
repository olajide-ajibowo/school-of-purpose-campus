import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";

// Every piece of website wording or picture an admin can change, with the page's built-in default.
export type FieldKind = "text" | "long" | "image" | "link";
export type SiteField = { key: string; page: string; section: string; label: string; kind: FieldKind; default: string };

const f = (page: string, section: string, key: string, label: string, kind: FieldKind, def: string): SiteField => ({ key, page, section, label, kind, default: def });

const HOME_FEATURES = [
  ["Live online classes", "Learn practically from real lecturers in live classes on Zoom, from any device."],
  ["Guided programme", "Courses, lessons, readings, assignments and assessments in one place."],
  ["Prophetic Studio", "A guided workspace where you build your purpose blueprint."],
  ["Campus life", "Chapel, Purpose Square, tribes and games that make the school feel alive."],
  ["Lecturer mentorship", "Submit your work, receive feedback and grow with guidance."],
  ["Verifiable certificate", "Graduate with a certificate that anyone can verify online."],
];

const HOME_LEVELS = [
  ["Awaken", "Look Up", "Begin the journey of self-discovery and understand what purpose really is."],
  ["Discover", "Look Within", "Explore your strengths, gifts, experiences and possible assignments."],
  ["Become", "Character and Discipline", "Develop character, capacity, discipline and the blueprint for purposeful living."],
  ["Deploy", "Look Around You", "Turn learning into practical assignments, service and real-world impact."],
];

const ABOUT_APPROACH = [
  ["Look Up", "Build a foundational understanding of purpose and calling."],
  ["Look Within", "Explore your strengths, gifts, interests and potential."],
  ["Look Around", "See the real problems, needs and opportunities you can serve."],
  ["Build Your Blueprint", "Turn discovery into a structured plan."],
  ["Graduate With It", "Leave with a practical document and clearer next steps."],
];

const ABOUT_STAGES = [
  ["Awaken", "Look Up", "Ask deeper questions about purpose, meaning and direction."],
  ["Discover", "Look Within", "Explore strengths, gifts, experiences, values and areas of contribution."],
  ["Become", "Character and Discipline", "Develop the knowledge, character and capabilities to pursue purpose."],
  ["Deploy", "Look Around You", "Translate learning into action, service, projects and real-world contribution."],
];

const FOUNDER_BIO =
  "Olajide Ajibowo is a lawyer, author, teacher, and purpose-development advocate. His work explores purpose, personal development, calling, identity, and the practical process of helping people understand their potential and use it meaningfully. As an author, he has written over ten books spanning purpose and personal development. His teaching and writing reflect a commitment to helping individuals move beyond passive inspiration towards greater understanding, intentional growth, and purposeful action. Through School of Purpose, he seeks to develop a learning environment where people can explore their purpose, engage with structured teachings, develop their ideas, and build a practical blueprint for their lives.";

export const SITE_FIELDS: SiteField[] = [
  f("Home page", "Notice bar", "home.banner", "Notice text (leave empty to hide the bar)", "text", ""),
  f("Home page", "Notice bar", "home.bannerLink", "Notice link (optional)", "link", ""),
  f("Home page", "Top of page", "home.heroTitle1", "Big heading, first line", "text", "Purpose Discovery"),
  f("Home page", "Top of page", "home.heroTitle2", "Big heading, second line", "text", "Starts Here."),
  f("Home page", "Top of page", "home.heroSubtitle", "Line under the heading", "text", "World's First Virtual Purpose University"),
  f("Home page", "Top of page", "home.heroButton", "Main button", "text", "Begin Your Journey"),
  f("Home page", "Top of page", "home.heroButton2", "Second button", "text", "Explore the University"),
  f("Home page", "Top of page", "home.heroImage", "Background picture", "image", "https://images.unsplash.com/photo-1462536943532-57a629f6cc60?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&q=80&w=1600"),
  ...HOME_LEVELS.flatMap(([n, t, x], i) => [
    f("Home page", "Four phases", `home.level${i + 1}Name`, `Phase ${i + 1} name`, "text", n),
    f("Home page", "Four phases", `home.level${i + 1}Tagline`, `Phase ${i + 1} tagline`, "text", t),
    f("Home page", "Four phases", `home.level${i + 1}Text`, `Phase ${i + 1} text`, "long", x),
  ]),
  f("Home page", "The School", "home.schoolHeading", "Heading", "text", "A University for discovering your God-given purpose"),
  f("Home page", "The School", "home.schoolBody", "Paragraph", "long", "You were born for something, and the School of Purpose exists to help you find it, shape it and live it. Learn from real lecturers in free online classes, grow with a community walking the same road, and leave with your Prophetic Blueprint: a clear, written account of who you are and what you are called to do."),
  ...HOME_FEATURES.flatMap(([t, x], i) => [
    f("Home page", "The School", `home.feature${i + 1}Title`, `Feature ${i + 1} title`, "text", t),
    f("Home page", "The School", `home.feature${i + 1}Text`, `Feature ${i + 1} text`, "long", x),
  ]),
  f("Home page", "Pricing", "home.pricingHeading", "Heading", "text", "Everything you need to begin, free."),
  f("Home page", "Closing call", "home.ctaHeading", "Heading", "text", "Ready to discover your purpose?"),
  f("Home page", "Closing call", "home.ctaBody", "Text", "long", "Register today and take your first step into the campus."),

  f("About page", "Top of page", "about.heroTitle1", "Heading, first part", "text", "Purpose Discovery"),
  f("About page", "Top of page", "about.heroTitle2", "Heading, highlighted part", "text", "Starts Here."),
  f("About page", "Top of page", "about.heroBody", "Intro", "long", "School of Purpose exists to help people discover purpose, develop their potential and be intentional about their contribution."),
  ...ABOUT_APPROACH.flatMap(([n, x], i) => [
    f("About page", "Our approach", `about.approach${i + 1}Name`, `Step ${i + 1} name`, "text", n),
    f("About page", "Our approach", `about.approach${i + 1}Text`, `Step ${i + 1} text`, "long", x),
  ]),
  f("About page", "Our vision", "about.vision", "Vision", "long", "To offer purpose education through a guided virtual learning environment, using structured programmes, teaching resources, books, assignments, community discussions and guided exercises."),
  ...ABOUT_STAGES.flatMap(([n, t, x], i) => [
    f("About page", "Four phases", `about.stage${i + 1}Name`, `Phase ${i + 1} name`, "text", n),
    f("About page", "Four phases", `about.stage${i + 1}Tagline`, `Phase ${i + 1} tagline`, "text", t),
    f("About page", "Four phases", `about.stage${i + 1}Text`, `Phase ${i + 1} text`, "long", x),
  ]),
  f("About page", "Founder", "about.founderName", "Name", "text", "Olajide Ajibowo, Esq."),
  f("About page", "Founder", "about.founderBio", "Biography", "long", FOUNDER_BIO),
  f("About page", "Founder", "about.founderImage", "Photo", "image", "/brand/founder.jpg"),
  f("About page", "Closing call", "about.ctaHeading", "Heading", "text", "Begin the journey"),
  f("About page", "Closing call", "about.ctaButton", "Button", "text", "Explore Programmes"),
];

const DEFAULTS = new Map(SITE_FIELDS.map((x) => [x.key, x.default]));

// Returns a lookup for page wording: the admin's version if set, otherwise the built-in text.
export function useSiteContent() {
  const saved = useQuery(api.site.content.all, {});
  return (key: string): string => saved?.[key] ?? DEFAULTS.get(key) ?? "";
}
