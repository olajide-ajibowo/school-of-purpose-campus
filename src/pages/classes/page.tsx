import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "convex/react";
import { CalendarDays, Video } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { meetingProvider } from "@/convex/live/meetingLink.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";

export default function ClassesPage() {
  const navigate = useNavigate();
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  const enrolled = (enrolments?.length ?? 0) > 0;
  // Captured once so the list does not re-render every second.
  const [now] = useState(() => Date.now());
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">Lecture Hall</h1>
        <p className="text-muted-foreground">Your timetable. Join live classes in a few taps.</p>
      </div>
      {schedule === undefined ? (
        <Skeleton className="h-40 w-full" />
      ) : schedule.length === 0 ? (
        <Empty>
          <EmptyHeader>
            <EmptyMedia variant="icon"><CalendarDays /></EmptyMedia>
            <EmptyTitle>No class is scheduled yet</EmptyTitle>
            <EmptyDescription>
              {enrolled
                ? "When your lecturers schedule the next class, it will appear here with its Zoom link."
                : <>Join a cohort to get a class timetable. <Link to="/admissions" className="text-primary underline">Go to Admissions</Link></>}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <div className="space-y-3">
          {schedule.map((s) => {
            const start = new Date(s.startsAt).getTime();
            const live = now >= start - 15 * 60000 && now <= start + s.durationMin * 60000;
            return (
              <div key={s._id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-5">
                <div>
                  <p className="font-serif text-lg font-semibold">{s.title}</p>
                  <p className="text-sm text-muted-foreground">
                    {new Date(s.startsAt).toLocaleString([], { dateStyle: "full", timeStyle: "short" })} &middot; {s.durationMin} min &middot; {s.lecturerName}
                    {s.meetingUrl && <> &middot; on {meetingProvider(s.meetingUrl)}</>}
                  </p>
                </div>
                <Button onClick={() => navigate(`/classes/${s._id}`)} variant={live ? "default" : "secondary"}>
                  <Video className="size-4" /> {live ? "Join now" : "Details"}
                </Button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
