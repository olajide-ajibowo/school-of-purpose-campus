import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { format } from "date-fns";
import { api } from "@/convex/_generated/api.js";

const isLink = (s: string) => /^https?:\/\//i.test(s);

// Pink tile, shown only when the student has an upcoming admission interview.
export default function InterviewCard() {
  const next = useQuery(api.academics.interviews.myNext, {});
  if (!next) return null;
  const d = new Date(next.startsAt);
  const link = next.location && isLink(next.location) ? next.location : null;
  const body = (
    <>
      <span className="text-sm font-semibold opacity-80">Interview</span>
      <span className="bento-display mt-2 text-[3.125rem] font-extrabold leading-none sm:text-[4rem]">{d.getDate()}</span>
      <span className="text-sm font-semibold sm:text-[15px]">{format(d, "EEE, MMM, h:mm a")}</span>
      <span className="mt-auto pt-3 text-[13px] opacity-80 sm:text-sm">
        {next.durationMinutes} minutes. {link ? "Tap to join." : next.location ? next.location : "Link coming soon."}
      </span>
    </>
  );
  const cls = "relative flex min-h-[11.25rem] flex-col overflow-hidden rounded-[1.625rem] bg-[#FCE4F0] p-5 text-[#5A1638] sm:rounded-[2rem] sm:p-7";
  return link
    ? <a href={link} target="_blank" rel="noreferrer" className={cls}>{body}</a>
    : <Link to={`/admissions/apply/${next.cohortId}`} className={cls}>{body}</Link>;
}
