import { HandHeart, Mail,
  BarChart3,
  BookOpen,
  CircleHelp,
  Bot,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileCheck2,
  FileQuestion,
  GraduationCap,
  Flag,
  Inbox,
  Library,
  LineChart,
  Megaphone,
  Globe,
  Network,
  PenLine,
  UploadCloud,
  UserPlus,
  Users,
  UsersRound,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type SectionId =
  | "insights" | "admissions" | "cohorts" | "users" | "enquiries" | "volunteers"
  | "programmes" | "curriculum" | "uploads" | "sessions" | "knowledge"
  | "grading" | "exams" | "outcomes" | "blueprints" | "progress"
  | "moderation" | "tribes" | "announcements" | "engagement" | "referrals" | "school" | "pricing" | "website" | "guide";

export type Section = {
  id: SectionId;
  label: string;
  description: string;
  icon: LucideIcon;
  adminOnly?: boolean;
};

export type SectionGroup = { label: string; sections: Section[] };

// Grouped by the job staff are doing, so 17 areas read as 4 short lists instead of one wall of tabs.
export const SECTION_GROUPS: SectionGroup[] = [
  {
    label: "Overview",
    sections: [
      { id: "insights", label: "Insights", description: "Sign-ups, activity and exam pass rates at a glance.", icon: BarChart3, adminOnly: true },
      { id: "guide", label: "Staff guide", description: "Step-by-step help for the jobs staff do most.", icon: CircleHelp },
    ],
  },
  {
    label: "People",
    sections: [
      { id: "admissions", label: "Admissions", description: "Review applications and admit new students.", icon: UserPlus, adminOnly: true },
      { id: "cohorts", label: "Cohorts", description: "Create intakes, open admissions and manage each roster.", icon: UsersRound, adminOnly: true },
      { id: "users", label: "Users", description: "Everyone on the campus and the role they hold.", icon: Users, adminOnly: true },
      { id: "enquiries", label: "Enquiries", description: "Messages sent from the contact form.", icon: Inbox, adminOnly: true },
      { id: "volunteers", label: "Volunteers", description: "Applications from the Vacancies page.", icon: HandHeart, adminOnly: true },
    ],
  },
  {
    label: "Teaching",
    sections: [
      { id: "programmes", label: "Programmes", description: "Create programmes, set them free or paid, and publish them.", icon: GraduationCap, adminOnly: true },
      { id: "curriculum", label: "Curriculum", description: "Phases, courses and lessons students see.", icon: BookOpen, adminOnly: true },
      { id: "uploads", label: "Curriculum Uploads", description: "Bulk-upload lesson videos, notes and PDFs.", icon: UploadCloud, adminOnly: true },
      { id: "sessions", label: "Live classes", description: "Schedule live classes and link them to lessons.", icon: CalendarDays, adminOnly: true },
      { id: "knowledge", label: "Knowledge", description: "Books and teachings BOWO AI learns from.", icon: Library },
    ],
  },
  {
    label: "Assessment",
    sections: [
      { id: "grading", label: "Grading", description: "Written assignments waiting for a score and feedback.", icon: ClipboardCheck },
      { id: "exams", label: "Exams", description: "Build exams and review attempts.", icon: FileQuestion },
      { id: "outcomes", label: "Outcomes", description: "Course outcome submissions, routine prompts and Blueprint Defences.", icon: FileCheck2 },
      { id: "blueprints", label: "Blueprints", description: "Prophetic Blueprints waiting for review.", icon: PenLine },
      { id: "progress", label: "Progress", description: "How far each student has got.", icon: LineChart },
    ],
  },
  {
    label: "Community",
    sections: [
      { id: "announcements", label: "Announcements", description: "Post news to every student.", icon: Megaphone, adminOnly: true },
      { id: "engagement", label: "Letters and welcome emails", description: "The Monday Letter, the welcome series and Purpose Hour reminders.", icon: Mail, adminOnly: true },
      { id: "tribes", label: "Tribes", description: "Purpose Square tribes and the words used to match students.", icon: Network },
      { id: "moderation", label: "Moderation", description: "Reports from the Square and messages.", icon: Flag },
      { id: "referrals", label: "BOWO requests", description: "Students who asked BOWO AI to involve a lecturer.", icon: Bot },
    ],
  },
  {
    label: "Settings",
    sections: [
      { id: "pricing", label: "Pricing and access", description: "Fees, coupons, preview lessons and granting access.", icon: Wallet, adminOnly: true },
      { id: "website", label: "Website content", description: "Change the words and pictures on the home and about pages.", icon: Globe, adminOnly: true },
      { id: "school", label: "School details", description: "Contact details shown to the public, and the student handbook.", icon: Building2, adminOnly: true },
    ],
  },
];

export function visibleGroups(isAdmin: boolean): SectionGroup[] {
  return SECTION_GROUPS
    .map((g) => ({ ...g, sections: g.sections.filter((s) => isAdmin || !s.adminOnly) }))
    .filter((g) => g.sections.length > 0);
}

export function findSection(groups: SectionGroup[], id: string | null): Section | undefined {
  return groups.flatMap((g) => g.sections).find((s) => s.id === id);
}
