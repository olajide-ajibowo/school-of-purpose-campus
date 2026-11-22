import { motion } from "motion/react";
import { Link } from "react-router-dom";
import { useQuery } from "convex/react";
import { ArrowRight, BookOpen, Compass, Lock, Rocket, Sprout, type LucideIcon } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { Button } from "@/components/ui/button.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { cn } from "@/lib/utils.ts";
import { levelBlurb, levelName, levelTagline } from "@/lib/levels.ts";

const STAGE_STYLE: Record<number, { icon: LucideIcon; band: string }> = {
  100: { icon: Sprout, band: "from-primary to-chart-3" },
  200: { icon: Compass, band: "from-chart-5 to-chart-2" },
  300: { icon: BookOpen, band: "from-chart-3 to-primary" },
  400: { icon: Rocket, band: "from-chart-2 to-primary" },
};

export default function LearnPage() {
  const { isStaff } = useViewer();
  const enrolments = useQuery(api.academics.enrolment.myEnrolments, {});
  const programmes = useQuery(api.academics.catalog.listProgrammes, {});

  if (enrolments === undefined || programmes === undefined) {
    return <Skeleton className="h-60 w-full" />;
  }
  const ids = isStaff
    ? programmes.map((p) => p._id)
    : enrolments.filter((e) => e.enrolment.status !== "withdrawn").map((e) => e.enrolment.programmeId);

  if (ids.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon"><Lock /></EmptyMedia>
          <EmptyTitle>Enrol to start learning</EmptyTitle>
          <EmptyDescription>Join a cohort at the Admissions Gate to unlock your courses.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          <Button asChild><Link to="/admissions">Go to Admissions</Link></Button>
        </EmptyContent>
      </Empty>
    );
  }
  return (
    <div className="space-y-10">
      {ids.map((id) => (
        <ProgrammeCourses key={id} programmeId={id} />
      ))}
    </div>
  );
}

function ProgrammeCourses({ programmeId }: { programmeId: Id<"programmes"> }) {
  const data = useQuery(api.academics.catalog.getProgramme, { programmeId });
  if (data === undefined) return <Skeleton className="h-40 w-full" />;
  if (data === null) return null;
  const levels = [...new Set(data.courses.map((c) => c.level))];
  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-semibold">{data.programme.title}</h1>
        <p className="text-muted-foreground">{data.programme.description}</p>
      </div>
      {levels.map((level) => {
        const style = STAGE_STYLE[level] ?? STAGE_STYLE[100]!;
        const StageIcon = style.icon;
        const courses = data.courses.filter((c) => c.level === level);
        return (
          <div key={level} className="space-y-3">
            <div className={cn("flex items-center gap-4 rounded-2xl bg-gradient-to-r p-4 text-white shadow-lg", style.band)}>
              <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-white/20 backdrop-blur">
                <StageIcon className="size-6" />
              </div>
              <div className="min-w-0">
                <h2 className="text-xl font-bold uppercase tracking-widest">{levelName(level)}</h2>
                <p className="text-sm font-medium text-white">{levelTagline(level)}</p>
                <p className="text-sm text-white/85">{levelBlurb(level)}</p>
              </div>
              <span className="ml-auto font-serif text-4xl font-semibold text-white/40">{String(Math.floor(level / 100)).padStart(2, "0")}</span>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {courses.map((c, i) => (
                <motion.div key={c._id} initial={{ opacity: 0, y: 18 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ delay: (i % 4) * 0.05, duration: 0.4 }} whileHover={{ y: -4 }}>
                  <Link to={`/learn/${c._id}`} className="group flex h-full gap-3 rounded-2xl border border-foreground/10 bg-card/80 p-5 shadow-[0_8px_24px_-10px_rgb(0_0_0/0.2)] backdrop-blur-xl transition-colors hover:border-primary">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-full bg-secondary font-serif text-sm font-semibold text-primary">{i + 1}</div>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold group-hover:text-primary">{c.title}</p>
                      <p className="mt-1 text-sm text-muted-foreground">Outcome: {c.outcome}</p>
                    </div>
                    <ArrowRight className="size-4 shrink-0 self-center text-primary transition-transform group-hover:translate-x-1" />
                  </Link>
                </motion.div>
              ))}
            </div>
          </div>
        );
      })}
    </section>
  );
}
