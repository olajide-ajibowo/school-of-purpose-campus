import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { motion } from "motion/react";
import { BookOpen, ChevronRight, Compass, Plus, Rocket, Sprout, type LucideIcon } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Progress } from "@/components/ui/progress.tsx";
import { Switch } from "@/components/ui/switch.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Empty, EmptyContent, EmptyDescription, EmptyHeader, EmptyMedia, EmptyTitle } from "@/components/ui/empty.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { LEVELS, levelBlurb, levelName } from "@/lib/levels.ts";
import { useFields } from "../_lib/use-fields.ts";
import CourseEditor from "./curriculum/course-editor.tsx";
import StructureView from "./curriculum/structure-view.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";

const STAGE_ICON: Record<number, LucideIcon> = { 100: Sprout, 200: Compass, 300: BookOpen, 400: Rocket };

function NewCourseForm({ programmeId }: { programmeId: Id<"programmes"> }) {
  const createCourse = useMutation(api.academics.catalog.createCourse);
  const cf = useFields({ level: "100", title: "", outcome: "" });
  const { run, pending } = useAction(
    () =>
      createCourse({
        programmeId,
        level: Number(cf.values.level),
        title: cf.values.title.trim(),
        description: cf.values.outcome.trim(),
        outcome: cf.values.outcome.trim(),
        source: "School of Purpose",
      }),
    "Course added. Open it above to add lessons.",
  );
  return (
    <form
      className="grid gap-2 sm:grid-cols-[1fr_200px]"
      onSubmit={async (e) => {
        e.preventDefault();
        if (await run()) cf.reset();
      }}
    >
      <Input required placeholder="Course title" value={cf.values.title} onChange={cf.set("title")} />
      <Select value={cf.values.level} onValueChange={(v) => cf.set("level")({ target: { value: v } })}>
        <SelectTrigger aria-label="Stage"><SelectValue /></SelectTrigger>
        <SelectContent>{LEVELS.map((l) => <SelectItem key={l} value={String(l)}>{levelName(l)}</SelectItem>)}</SelectContent>
      </Select>
      <Input required className="sm:col-span-2" placeholder="What students will achieve" value={cf.values.outcome} onChange={cf.set("outcome")} />
      <Button type="submit" className="sm:col-span-2 sm:justify-self-start" disabled={pending}><Plus className="size-4" /> Add course</Button>
    </form>
  );
}

function CourseList({ programmeId, onOpen }: { programmeId: Id<"programmes">; onOpen: (id: Id<"courses">) => void }) {
  const courses = useQuery(api.academics.catalog.adminOutline, { programmeId });
  if (courses === undefined) {
    return <div className="grid gap-3 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-24 rounded-2xl" />)}</div>;
  }
  if (courses.length === 0) return <p className="text-sm text-muted-foreground">No courses yet. Add one below.</p>;
  const levels = [...new Set(courses.map((c) => c.level))];
  return (
    <div className="space-y-8">
      {levels.map((level) => {
        const Icon = STAGE_ICON[level] ?? Sprout;
        return (
          <section key={level} className="space-y-3">
            <div className="flex items-center gap-3">
              <span className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Icon className="size-5" aria-hidden="true" /></span>
              <div>
                <h3 className="text-lg font-semibold">{levelName(level)}</h3>
                <p className="text-xs text-muted-foreground">{levelBlurb(level)}</p>
              </div>
            </div>
            <div className="grid gap-3 md:grid-cols-2">
              {courses.filter((c) => c.level === level).map((c, i) => {
                const pct = c.lessonCount ? Math.round((c.readyCount / c.lessonCount) * 100) : 0;
                return (
                  <motion.button
                    key={c._id}
                    type="button"
                    onClick={() => onOpen(c._id)}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: i * 0.04, duration: 0.3, ease: "easeOut" }}
                    className="group flex cursor-pointer items-center gap-4 rounded-2xl border border-foreground/10 bg-card p-4 text-left shadow-[0_8px_24px_-14px_rgb(0_0_0/0.25)] transition-colors hover:border-primary"
                  >
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="font-semibold leading-snug group-hover:text-primary">{c.code && <span className="font-mono text-primary">{c.code} </span>}{c.title}</p>
                      <div className="flex items-center gap-3">
                        <Progress value={pct} className="h-1.5 max-w-40" aria-label="Lessons with content" />
                        <span className="text-xs text-muted-foreground">
                          {c.lessonCount === 0 ? "No lessons yet" : `${c.readyCount} of ${c.lessonCount} lessons ready`}
                        </span>
                      </div>
                    </div>
                    <span className="hidden shrink-0 text-sm font-medium text-primary sm:inline">Edit content</span>
                    <ChevronRight className="size-5 shrink-0 text-primary transition-transform group-hover:translate-x-1" aria-hidden="true" />
                  </motion.button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function SetupPanel({ hasProgrammes }: { hasProgrammes: boolean }) {
  const seed = useMutation(api.seed.seedCurriculum);
  const createProgramme = useMutation(api.academics.catalog.createProgramme);
  const seeding = useAction(() => seed({}), "Curriculum created");
  const pf = useFields({ title: "", description: "" });
  const progAction = useAction(() => createProgramme(pf.values), "Programme created");
  return (
    <div className="space-y-4">
      {!hasProgrammes && (
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">Start quickly with the School of Purpose outline (Awaken to Deploy). You then fill in each lesson.</p>
          <Button disabled={seeding.pending} onClick={() => seeding.run()}>Create School of Purpose curriculum</Button>
        </div>
      )}
      <form
        className="grid gap-2"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await progAction.run()) pf.reset();
        }}
      >
        <p className="text-sm font-semibold">New programme <span className="font-normal text-muted-foreground">(set fees and publishing in Programmes)</span></p>
        <Input required placeholder="Programme title" value={pf.values.title} onChange={pf.set("title")} />
        <Textarea required placeholder="Description" value={pf.values.description} onChange={pf.set("description")} />
        <Button type="submit" variant="secondary" className="justify-self-start" disabled={progAction.pending}>Create programme</Button>
      </form>
    </div>
  );
}

export default function CurriculumTab() {
  const programmes = useQuery(api.academics.catalog.listProgrammes, {});
  const setPublished = useMutation(api.academics.catalog.setProgrammePublished);
  // The open course lives in the URL so the browser back button returns to the list.
  const [searchParams, setSearchParams] = useSearchParams();
  // Programmes can open Curriculum on themselves with ?programme=<id>.
  const [chosenProgramme, setChosenProgramme] = useState<string>(() => searchParams.get("programme") ?? "");
  const courseId = searchParams.get("course") as Id<"courses"> | null;
  const view = searchParams.get("view") === "structure" ? "structure" : "current";
  const setView = (v: string) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "curriculum");
    next.set("view", v);
    setSearchParams(next);
  };
  const setCourseId = (id: Id<"courses"> | null) => {
    const next = new URLSearchParams(searchParams);
    next.set("tab", "curriculum");
    if (id) next.set("course", id);
    else next.delete("course");
    setSearchParams(next);
  };

  if (programmes === undefined) return <Skeleton className="h-40 w-full rounded-2xl" />;
  if (programmes.length === 0) {
    return (
      <Empty className="rounded-2xl border bg-card">
        <EmptyHeader>
          <EmptyMedia variant="icon"><BookOpen /></EmptyMedia>
          <EmptyTitle>No curriculum yet</EmptyTitle>
          <EmptyDescription>Create the programme first, then add content to each course.</EmptyDescription>
        </EmptyHeader>
        <EmptyContent><SetupPanel hasProgrammes={false} /></EmptyContent>
      </Empty>
    );
  }

  // Default to the first programme so the existing courses show straight away.
  const programme = programmes.find((p) => p._id === chosenProgramme) ?? programmes[0]!;

  if (courseId) return <CourseEditor courseId={courseId} onBack={() => setCourseId(null)} />;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 rounded-2xl border bg-card p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 space-y-1">
          <h2 className="text-2xl font-semibold">Course content</h2>
          <p className="text-sm text-muted-foreground">Pick a course to write its lessons. Students see your changes immediately.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {programmes.length > 1 && (
            <Select value={programme._id} onValueChange={setChosenProgramme}>
              <SelectTrigger className="w-56" aria-label="Programme"><SelectValue /></SelectTrigger>
              <SelectContent>{programmes.map((p) => <SelectItem key={p._id} value={p._id}>{p.title}</SelectItem>)}</SelectContent>
            </Select>
          )}
          <div className="flex items-center gap-2">
            <Switch
              id="programme-published"
              checked={programme.isPublished}
              onCheckedChange={(v) => void setPublished({ programmeId: programme._id, isPublished: v })}
            />
            <Label htmlFor="programme-published">{programme.isPublished ? "Visible to students" : "Hidden (draft)"}</Label>
          </div>
        </div>
      </div>

      <Tabs value={view} onValueChange={(v) => setView(v)}>
        <TabsList className="w-full sm:w-auto">
          <TabsTrigger value="current" className="cursor-pointer">Courses</TabsTrigger>
          <TabsTrigger value="structure" className="cursor-pointer">Programme overview</TabsTrigger>
        </TabsList>
        <TabsContent value="structure" className="pt-4"><StructureView onOpenCourse={setCourseId} /></TabsContent>
        <TabsContent value="current" className="space-y-8 pt-4">
      <CourseList programmeId={programme._id} onOpen={setCourseId} />

      <details className="group rounded-2xl border bg-card p-5">
        <summary className="cursor-pointer list-none font-semibold">
          <span className="group-open:hidden">+ </span><span className="hidden group-open:inline">− </span>
          Add a new course to {programme.title}
        </summary>
        <div className="pt-4"><NewCourseForm programmeId={programme._id} /></div>
      </details>

      <details className="group rounded-2xl border border-dashed p-5">
        <summary className="cursor-pointer list-none text-sm font-medium text-muted-foreground">
          <span className="group-open:hidden">+ </span><span className="hidden group-open:inline">− </span>
          Programme setup
        </summary>
        <div className="pt-4"><SetupPanel hasProgrammes /></div>
      </details>
        </TabsContent>
      </Tabs>
    </div>
  );
}
