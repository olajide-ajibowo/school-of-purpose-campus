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
    <section className="flex flex-col gap-4 rounded-2xl border border-primary/30 bg-gradient-to-r from-primary/10 to-card p-5 shadow-sm sm:flex-row sm:items-center">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><CalendarClock className="size-5" /></span>
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Admission interview</p>
        <p className="font-serif text-lg font-semibold">{format(new Date(next.startsAt), "EEEE d MMMM, h:mm a")}</p>
        <p className="text-sm text-muted-foreground">
          {next.durationMinutes} minutes · {next.cohortName}
          {!link && (next.location ? ` · ${next.location}` : " · The school will share the meeting link here")}
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        {link && (
          <Button asChild>
            <a href={link} target="_blank" rel="noreferrer"><Video className="size-4" /> Join interview</a>
          </Button>
        )}
        <Button asChild variant="ghost">
          <Link to={`/admissions/apply/${next.cohortId}`}>Details</Link>
        </Button>
      </div>
    </section>
  );
}
