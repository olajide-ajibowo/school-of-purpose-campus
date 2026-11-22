import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import ApplicationCard from "./application-card.tsx";

export default function CohortApplications({ cohortId }: { cohortId: Id<"cohorts"> }) {
  const apps = useQuery(api.academics.admission.listForCohort, { cohortId });
  if (apps === undefined) return <Skeleton className="h-12 w-full" />;
  const waiting = apps.filter((a) => a.app.status === "submitted").length;
  return (
    <div className="space-y-2">
      <p className="text-sm font-semibold">
        Admission forms <span className="font-normal text-muted-foreground">{apps.length} received{waiting ? `, ${waiting} waiting` : ""}</span>
      </p>
      {apps.length === 0 ? (
        <p className="text-sm text-muted-foreground">No forms yet.</p>
      ) : (
        <div className="space-y-2">{apps.map((a) => <ApplicationCard key={a.app._id} item={a} />)}</div>
      )}
    </div>
  );
}
