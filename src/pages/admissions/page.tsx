import { useQuery } from "convex/react";
import { CalendarRange } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useProgrammeSummary } from "@/hooks/use-programme-summary.ts";
import AdmissionsHero from "./_components/admissions-hero.tsx";
import AdmissionSteps from "./_components/admission-steps.tsx";
import CurriculumCard from "./_components/curriculum-card.tsx";
import AdmissionFaq from "./_components/admission-faq.tsx";
import CohortCard from "./_components/cohort-card.tsx";
import PricingSection from "@/components/pricing-section.tsx";
import HandbookCard from "@/components/handbook-card.tsx";
import TourVideo from "@/components/tour-video.tsx";

export default function AdmissionsPage() {
  const open = useQuery(api.academics.enrolment.openCohorts, {});
  const mine = useQuery(api.academics.enrolment.myEnrolments, {});
  const statuses = useQuery(api.academics.admission.myStatuses, {});
  const offerings = useQuery(api.academics.pricing.publicOfferings, {});
  const dues = useQuery(api.payments.student.myDues, {});
  const summary = useProgrammeSummary();
  const joinedIds = new Set(mine?.map((m) => m.enrolment.cohortId));
  const dueIds = new Set(dues?.map((d) => d.cohortId));
  const offeringFor = new Map(offerings?.map((o) => [o._id, o]));

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      <AdmissionsHero weeks={offerings?.[0]?.counts.weeks} />
      <HandbookCard />
      <CurriculumCard />

      <section className="space-y-3">
        <h2 className="text-xl font-semibold">Open cohorts</h2>
        {open === undefined ? (
          <div className="grid gap-4 md:grid-cols-2">
            {Array.from({ length: 2 }).map((_, i) => <Skeleton key={i} className="h-96 w-full rounded-3xl" />)}
          </div>
        ) : open.length === 0 ? (
          <Empty className="rounded-3xl border border-dashed">
            <EmptyHeader>
              <EmptyMedia variant="icon"><CalendarRange /></EmptyMedia>
              <EmptyTitle>No cohorts open</EmptyTitle>
              <EmptyDescription>Admissions are closed right now. Please check back soon.</EmptyDescription>
            </EmptyHeader>
          </Empty>
        ) : (
          <div className={open.length > 1 ? "grid gap-4 md:grid-cols-2" : "mx-auto max-w-xl"}>
            {open.map(({ cohort, programme, seatsLeft }, i) => (
              <CohortCard
                key={cohort._id}
                index={i}
                cohort={cohort}
                programme={programme}
                seatsLeft={seatsLeft}
                offering={programme ? offeringFor.get(programme._id) : undefined}
                joined={joinedIds.has(cohort._id)}
                status={statuses?.[cohort._id]}
                due={dueIds.has(cohort._id)}
              />
            ))}
          </div>
        )}
      </section>

      <AdmissionSteps />

      <TourVideo compact />

      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-semibold">Ways to study</h2>
          <p className="text-sm text-muted-foreground">Start free, get a Campus Pass, or pay once for a single programme.</p>
        </div>
        <PricingSection className="pt-3" />
      </section>

      <AdmissionFaq summary={summary} />
    </div>
  );
}
