import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { format } from "date-fns";
import { CalendarClock, Video } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";

const isLink = (s: string) => /^https?:\/\//i.test(s);

// Shows only when the student has an upcoming admission interview.
export default function InterviewCard() {
  const next = useQuery(api.academics.interviews.myNext, {});
  if (!next) return null;
  const link = next.location && isLink(next.location) ? next.location : null;
  return (
    <section className="flex h-full flex-col gap-3 rounded-3xl border border-primary/20 bg-primary/5 p-6 shadow-sm">
      <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground"><CalendarClock className="size-4 text-primary" aria-hidden="true" /> Admission interview</p>
      <p className="font-serif text-2xl font-semibold text-primary">{format(new Date(next.startsAt), "EEEE d MMMM")}</p>
      <p className="text-sm text-muted-foreground">
        {format(new Date(next.startsAt), "h:mm a")} for {next.durationMinutes} minutes, {next.cohortName}.
        {!link && (next.location ? ` ${next.location}` : " The school will share the meeting link here.")}
      </p>
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        {link && (
          <Button asChild className="rounded-full">
            <a href={link} target="_blank" rel="noreferrer"><Video className="size-4" /> Join interview</a>
          </Button>
        )}
        <Button asChild variant="ghost" className="-ml-3 text-primary">
          <Link to={`/admissions/apply/${next.cohortId}`}>View details</Link>
        </Button>
      </div>
    </section>
  );
}
