import { useQuery } from "convex/react";
import { CalendarRange } from "lucide-react";
import { format, parseISO } from "date-fns";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useProgrammeSummary } from "@/hooks/use-programme-summary.ts";
import AdmissionsHero from "./_components/admissions-hero.tsx";
import AdmissionSteps from "./_components/admission-steps.tsx";
import AdmissionFaq from "./_components/admission-faq.tsx";
import CohortCard from "./_components/cohort-card.tsx";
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
  const first = open?.[0];
  const offeringFor = new Map(offerings?.map((o) => [o._id, o]));

  return (
    <div className="mx-auto max-w-6xl space-y-10">
      <AdmissionsHero
        weeks={first?.cohort.durationWeeks ?? offerings?.[0]?.counts.weeks}
        startLabel={first ? format(parseISO(first.cohort.startDate), "MMMM yyyy") : undefined}
      />

      <section aria-label="Open cohorts" className="relative z-30 mx-auto max-w-5xl space-y-6 px-0 sm:-mt-28 sm:px-6">
        {open === undefined ? (
          <div>
            {Array.from({ length: 1 }).map((_, i) => <Skeleton key={i} className="h-72 w-full rounded-3xl" />)}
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
          <div className="space-y-6">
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

      <div className="mx-auto max-w-5xl space-y-10 sm:px-6">
        <AdmissionSteps />
        <HandbookCard />

        <TourVideo compact />

        <AdmissionFaq summary={summary} />
      </div>
    </div>
  );
}
