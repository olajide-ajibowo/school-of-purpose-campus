import { useState } from "react";
import { useQuery } from "convex/react";
import { Inbox } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import ApplicationCard from "./application-card.tsx";

type Status = "submitted" | "approved" | "admitted" | "declined" | "withdrawn";

const EMPTY: Record<Status, string> = {
  submitted: "New admission forms appear here as soon as someone applies.",
  approved: "Students with provisional admission appear here until their interview is done.",
  admitted: "Students given final admission after their interview appear here.",
  declined: "Forms and provisional admissions you decline appear here. The applicant can reapply.",
  withdrawn: "Admissions you withdraw appear here. You can admit a student again from here.",
};

export default function AdmissionsTab() {
  const [status, setStatus] = useState<Status>("submitted");
  const apps = useQuery(api.academics.admission.listByStatus, { status });
  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-xl font-semibold">Admission forms</h2>
        <p className="text-sm text-muted-foreground">
          Step 1: giving provisional admission enrols the student and emails a signed provisional letter. Step 2: after the interview, give final admission and the final letter is emailed.
          To take a place back, open a provisional or final student and choose Withdraw admission. Every decision is emailed to the applicant.
        </p>
      </div>
      <Tabs value={status} onValueChange={(v) => setStatus(v as Status)}>
        <TabsList className="flex-wrap">
          <TabsTrigger value="submitted">Waiting</TabsTrigger>
          <TabsTrigger value="approved">Provisional</TabsTrigger>
          <TabsTrigger value="admitted">Final</TabsTrigger>
          <TabsTrigger value="declined">Declined</TabsTrigger>
          <TabsTrigger value="withdrawn">Withdrawn</TabsTrigger>
        </TabsList>
      </Tabs>
      {apps === undefined ? (
        <div className="space-y-2">{Array.from({ length: 3 }).map((_, i) => <Skeleton key={i} className="h-14 w-full" />)}</div>
      ) : apps.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><Inbox /></EmptyMedia>
            <EmptyTitle>Nothing here yet</EmptyTitle>
            <EmptyDescription>{EMPTY[status]}</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-2">{apps.map((a) => <ApplicationCard key={a.app._id} item={a} showCohort />)}</div>
      )}
    </div>
  );
}
