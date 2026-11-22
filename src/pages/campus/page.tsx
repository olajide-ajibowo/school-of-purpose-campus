import { Link, useNavigate } from "react-router-dom";
import { useQuery } from "convex/react";
import { Megaphone } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import CampusMap, { PLACES, lagosPhase, type Place, type Sign } from "./_components/campus-map.tsx";

const GREETING = { dawn: "Good morning", day: "Welcome back", dusk: "Good evening", night: "Good evening" } as const;

function classSign(startsAt: string | undefined, durationMin: number | undefined): Sign | null {
  if (!startsAt) return null;
  const start = new Date(startsAt).getTime();
  const now = Date.now();
  const end = start + (durationMin ?? 90) * 60_000;
  if (now >= start - 15 * 60_000 && now <= end) return { text: "Class is live", tone: "live" };
  if (start - now < 24 * 3600_000) return { text: `Class at ${new Date(start).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}`, tone: "gold" };
  return null;
}

function NextClass() {
  const navigate = useNavigate();
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const next = schedule?.[0];
  return (
    <div className="rounded-3xl bg-[linear-gradient(160deg,#1e1b4b,#3b0764)] p-5 text-white">
      <p className="text-sm text-amber-200">Next class</p>
      {schedule === undefined ? (
        <Skeleton className="mt-3 h-12 w-full bg-white/20" />
      ) : next ? (
        <>
          <p className="mt-1 font-serif text-xl font-semibold">{next.title}</p>
          <p className="text-sm text-white/75">{new Date(next.startsAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} with {next.lecturerName}</p>
          <Button className="mt-4 rounded-full bg-amber-400 text-[#1e1b4b] hover:bg-amber-300" onClick={() => navigate(`/classes/${next._id}`)}>Take me to class</Button>
        </>
      ) : (
        <p className="mt-1 text-sm text-white/75">No classes on your timetable yet.</p>
      )}
    </div>
  );
}

function Announcements() {
  const items = useQuery(api.announcements.list, {});
  return (
    <div className="rounded-3xl border bg-card p-5 shadow-sm">
      <h2 className="flex items-center gap-2 font-serif text-lg font-semibold"><Megaphone className="size-4 text-primary" aria-hidden="true" /> From the school</h2>
      {items === undefined ? <Skeleton className="mt-3 h-14" /> : items.length === 0 ? (
        <p className="mt-1 text-sm text-muted-foreground">No announcements right now.</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {items.slice(0, 3).map((a) => (
            <li key={a._id}>
              <p className="font-medium">{a.title}</p>
              <p className="line-clamp-2 text-sm text-muted-foreground">{a.body}</p>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function CampusPage() {
  const { viewer } = useViewer();
  const schedule = useQuery(api.live.sessions.mySchedule, {});
  const posts = useQuery(api.square.posts.recentCount, {});
  const blueprint = useQuery(api.blueprint.getMine, {});
  const devotions = useQuery(api.campus.chapel.list, {});
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  const next = schedule?.[0];
  const todayWord = devotions?.find((d) => !d.isRead);

  const signs: Record<string, Sign | null> = {
    lecture: classSign(next?.startsAt, next?.durationMin),
    square: posts ? { text: `${posts} new ${posts === 1 ? "post" : "posts"} today` } : null,
    studio: blueprint === null ? { text: "Start your blueprint" } : blueprint && blueprint.status !== "approved" ? null : null,
    chapel: todayWord ? { text: "A new devotion" } : null,
    gate: enrolments && enrolments.length === 0 ? { text: "Apply here" } : null,
  };
  const places: Place[] = PLACES.map((p) => ({ ...p, sign: signs[p.id] ?? null }));
  const first = (viewer?.displayName ?? viewer?.name)?.split(" ")[0];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-4xl font-semibold tracking-tight">{GREETING[lagosPhase()]}{first ? `, ${first}` : ""}</h1>
          <p className="text-muted-foreground">Tap a building to go in.</p>
        </div>
      </div>

      <CampusMap places={places} />

      <nav aria-label="Campus places" className="flex flex-wrap gap-2 md:hidden">
        {places.map((p) => (
          <Link key={p.id} to={p.to} className="rounded-full border bg-card px-3 py-1.5 text-sm font-medium">
            {p.name}{p.sign ? <span className="ml-1.5 text-xs text-amber-600">• {p.sign.text}</span> : null}
          </Link>
        ))}
      </nav>

      <div className="grid gap-4 md:grid-cols-2">
        <NextClass />
        <Announcements />
      </div>
    </div>
  );
}
