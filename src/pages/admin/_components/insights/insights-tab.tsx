import { useMemo, useState } from "react";
import { useQuery } from "convex/react";
import { Download, GraduationCap, Medal, UserPlus, Users } from "lucide-react";
import Papa from "papaparse";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from "recharts";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart.tsx";
import type { ChartConfig } from "@/components/ui/chart.tsx";
import { cn } from "@/lib/utils.ts";

const DAY_MS = 86_400_000;
const RANGES = [{ days: 7, label: "7 days" }, { days: 30, label: "30 days" }, { days: 90, label: "90 days" }] as const;
const STAGE_NAMES = ["Awaken", "Discover", "Become", "Deploy"];
const CARD = "rounded-2xl border border-foreground/10 bg-card/60 p-4 backdrop-blur-xl";

const activityConfig = {
  active: { label: "Active students", color: "var(--chart-1)" },
  signups: { label: "New sign-ups", color: "var(--chart-2)" },
} satisfies ChartConfig;
const passConfig = { rate: { label: "Pass rate %", color: "var(--chart-1)" } } satisfies ChartConfig;

function download(name: string, rows: object[]) {
  const csv = Papa.unparse(rows);
  const url = URL.createObjectURL(new Blob(["\ufeff" + csv], { type: "text/csv;charset=utf-8;" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function Stat({ icon: Icon, label, value }: { icon: typeof Users; label: string; value: number }) {
  return (
    <div className={CARD}>
      <Icon className="mb-2 size-5 text-primary" />
      <p className="text-3xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

export default function InsightsTab() {
  const [days, setDays] = useState<number>(30);
  // The range is fixed to whole local days so the query is stable and cached while the tab is open.
  const { from, to } = useMemo(() => {
    const end = new Date();
    end.setHours(24, 0, 0, 0);
    return { from: end.getTime() - days * DAY_MS, to: end.getTime() };
  }, [days]);
  const data = useQuery(api.insights.overview.overview, { from, to, tzOffsetMin: new Date().getTimezoneOffset() });

  const exportCsv = () => {
    if (!data) return;
    download(`insights-last-${days}-days.csv`, data.series.map((d) => ({
      Date: d.day, "New sign-ups": d.signups, "Active students": d.active, "Lessons completed": d.lessons, "Certificates issued": d.certificates,
    })));
  };
  const exportStages = () => {
    if (!data) return;
    download(`pass-rates-last-${days}-days.csv`, data.stages.map((s) => ({
      Stage: STAGE_NAMES[s.stage - 1], "Exams graded": s.graded, Passed: s.passed, "Pass rate %": s.graded ? Math.round((s.passed / s.graded) * 100) : "",
    })));
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-2">
          {RANGES.map((r) => (
            <button key={r.days} type="button" onClick={() => setDays(r.days)}
              className={cn("cursor-pointer rounded-full px-4 py-1.5 text-sm font-medium", days === r.days ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground")}>
              {r.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="secondary" onClick={exportCsv} disabled={!data}><Download className="size-4" /> Daily CSV</Button>
          <Button size="sm" variant="secondary" onClick={exportStages} disabled={!data}><Download className="size-4" /> Pass rates CSV</Button>
        </div>
      </div>

      {data === undefined ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <Stat icon={UserPlus} label="New sign-ups" value={data.totals.signups} />
            <Stat icon={Users} label="Active students" value={data.totals.activeStudents} />
            <Stat icon={GraduationCap} label="Lessons completed" value={data.totals.lessonsCompleted} />
            <Stat icon={Medal} label="Certificates issued" value={data.totals.certificates} />
          </div>
          {data.capped && <p className="text-xs text-muted-foreground">This range has a very large amount of activity, so figures show the first 5,000 records of each kind. Choose a shorter range for exact numbers.</p>}

          <div className={CARD}>
            <p className="mb-2 font-semibold">Activity each day</p>
            <ChartContainer config={activityConfig} className="h-56 w-full">
              <AreaChart data={data.series}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="day" tickFormatter={(d: string) => d.slice(5)} minTickGap={24} tickLine={false} />
                <YAxis allowDecimals={false} width={28} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Area dataKey="active" type="monotone" stroke="var(--color-active)" fill="var(--color-active)" fillOpacity={0.2} />
                <Area dataKey="signups" type="monotone" stroke="var(--color-signups)" fill="var(--color-signups)" fillOpacity={0.2} />
              </AreaChart>
            </ChartContainer>
          </div>

          <div className={CARD}>
            <p className="mb-1 font-semibold">Exam pass rate by stage</p>
            <p className="mb-2 text-xs text-muted-foreground">Graded attempts in this range, counted by the stage of the course the exam belongs to.</p>
            <ChartContainer config={passConfig} className="h-52 w-full">
              <BarChart data={data.stages.map((s) => ({ name: STAGE_NAMES[s.stage - 1], rate: s.graded ? Math.round((s.passed / s.graded) * 100) : 0, graded: s.graded }))}>
                <CartesianGrid vertical={false} />
                <XAxis dataKey="name" tickLine={false} />
                <YAxis domain={[0, 100]} width={32} tickLine={false} axisLine={false} />
                <ChartTooltip content={<ChartTooltipContent />} />
                <Bar dataKey="rate" fill="var(--color-rate)" radius={6} />
              </BarChart>
            </ChartContainer>
            <p className="mt-2 text-xs text-muted-foreground">
              {data.stages.map((s) => `${STAGE_NAMES[s.stage - 1]}: ${s.graded ? `${s.passed} of ${s.graded} passed` : "no graded exams"}`).join(" | ")}
            </p>
          </div>
        </>
      )}
    </div>
  );
}
