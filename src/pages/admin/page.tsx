import { Suspense, type ReactNode } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useViewer } from "@/hooks/use-viewer.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Badge } from "@/components/ui/badge.tsx";
import { lazyPage } from "@/lib/lazy-page.ts";
import CurriculumTab from "./_components/curriculum-tab.tsx";
import ProgrammesTab from "./_components/programmes-tab.tsx";
import CohortsTab from "./_components/cohorts-tab.tsx";
import SessionsTab from "./_components/sessions-tab.tsx";
import GradingTab from "./_components/grading-tab.tsx";
import AnnouncementsTab from "./_components/announcements-tab.tsx";
import EngagementTab from "./_components/engagement-tab.tsx";
import BlueprintsTab from "./_components/blueprints-tab.tsx";
import ModerationTab from "./_components/moderation-tab.tsx";
import ExamsTab from "./_components/exams-tab.tsx";
import EnquiriesTab from "./_components/enquiries-tab.tsx";
import VolunteersTab from "./_components/volunteers-tab.tsx";
import ReferralsTab from "./_components/referrals-tab.tsx";
import KnowledgeTab from "./_components/knowledge-tab.tsx";
import UsersTab from "./_components/users-tab.tsx";
import ProgressTab from "./_components/progress-tab.tsx";
import AdmissionsTab from "./_components/admissions-tab.tsx";
import UploadsTab from "./_components/uploads-tab.tsx";
import OutcomesTab from "./_components/outcomes-tab.tsx";
import SchoolTab from "./_components/school-tab.tsx";
import PricingTab from "./_components/pricing/pricing-tab.tsx";
import TribesTab from "./_components/tribes-tab.tsx";
import WebsiteTab from "./_components/website-tab.tsx";
import GuideTab from "./_components/guide-tab.tsx";
import StaffNav from "./_components/staff-nav.tsx";
import { findSection, visibleGroups, type SectionId } from "./_lib/sections.ts";

// Charts are heavy and only staff on the Insights tab need them.
const InsightsTab = lazyPage(() => import("./_components/insights/insights-tab.tsx"));

function sectionBody(id: SectionId, isAdmin: boolean, open: (id: SectionId) => void): ReactNode {
  switch (id) {
    case "insights": return <Suspense fallback={<Skeleton className="h-72 w-full" />}><InsightsTab /></Suspense>;
    case "admissions": return <AdmissionsTab />;
    case "cohorts": return <CohortsTab />;
    case "users": return <UsersTab />;
    case "enquiries": return <EnquiriesTab />;
    case "volunteers": return <VolunteersTab />;
    case "programmes": return <ProgrammesTab />;
    case "curriculum": return <CurriculumTab />;
    case "uploads": return <UploadsTab />;
    case "sessions": return <SessionsTab />;
    case "knowledge": return <KnowledgeTab isAdmin={isAdmin} />;
    case "grading": return <GradingTab />;
    case "exams": return <ExamsTab />;
    case "outcomes": return <OutcomesTab isAdmin={isAdmin} />;
    case "blueprints": return <BlueprintsTab />;
    case "progress": return <ProgressTab />;
    case "moderation": return <ModerationTab />;
    case "tribes": return <TribesTab />;
    case "announcements": return <AnnouncementsTab />;
    case "engagement": return <EngagementTab />;
    case "referrals": return <ReferralsTab />;
    case "school": return <SchoolTab />;
    case "pricing": return <PricingTab />;
    case "website": return <WebsiteTab />;
    case "guide": return <GuideTab isAdmin={isAdmin} onOpen={open} />;
  }
}

export default function AdminPage() {
  const { isLoading, isStaff, isAdmin, viewer } = useViewer();
  // ?tab=curriculum opens a section directly, e.g. from links elsewhere in the app.
  const [searchParams, setSearchParams] = useSearchParams();
  if (isLoading) return <Skeleton className="h-40 w-full" />;
  if (!isStaff) {
    return (
      <div className="py-16 text-center">
        <p className="font-semibold">Staff only</p>
        <Link to="/campus" className="text-primary underline">Back to campus</Link>
      </div>
    );
  }
  const groups = visibleGroups(isAdmin);
  const section = findSection(groups, searchParams.get("tab")) ?? findSection(groups, isAdmin ? "insights" : "grading") ?? groups[0].sections[0];
  const open = (id: SectionId) => {
    setSearchParams((p) => { p.set("tab", id); return p; }, { replace: true });
    window.scrollTo({ top: 0 });
  };
  const Icon = section.icon;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Staff portal</p>
          <h1 className="text-3xl font-semibold sm:text-4xl">Run the School</h1>
        </div>
        <Badge variant="secondary" className="gap-1.5 px-3 py-1 capitalize">
          <ShieldCheck className="size-3.5" /> {viewer?.role ?? "staff"}
        </Badge>
      </header>

      <div className="grid gap-6 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-10">
        <aside><StaffNav groups={groups} active={section.id} onChange={open} /></aside>

        <section aria-labelledby="staff-section-title" className="min-w-0 space-y-5">
          <div className="flex items-start gap-3 border-b pb-4">
            <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-primary/10 text-primary">
              <Icon className="size-5" />
            </span>
            <div className="min-w-0">
              <h2 id="staff-section-title" className="text-2xl font-semibold leading-tight">{section.label}</h2>
              <p className="text-sm text-muted-foreground">{section.description}</p>
            </div>
          </div>
          {sectionBody(section.id, isAdmin, open)}
        </section>
      </div>
    </div>
  );
}
