import { useState } from "react";
import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";
import { levelName } from "@/lib/levels.ts";
import { cn } from "@/lib/utils.ts";
import { EXAM_KINDS, EXAM_KIND_LIST, KIND_UI, type ExamKind } from "@/lib/exam-kinds.ts";
import ExamList from "./exams/exam-list.tsx";
import QuestionBank from "./exams/question-bank.tsx";
import EssayMarking from "./exams/essay-marking.tsx";

function Setup() {
  const courses = useQuery(api.exams.staff.courses, {});
  const [courseId, setCourseId] = useState<Id<"courses"> | null>(null);
  const [kind, setKind] = useState<ExamKind>("classwork");
  if (courses === undefined) return <Skeleton className="h-40 rounded-2xl" />;
  const levels = [...new Set(courses.map((c) => c.level))];
  const selected = courseId ?? courses[0]?._id ?? null;
  if (!selected) return <p className="text-sm text-muted-foreground">Add courses in the Curriculum tab first.</p>;

  return (
    <div className="space-y-5">
      <div className="grid gap-3 md:grid-cols-3">
        {EXAM_KIND_LIST.map((k) => {
          const ui = KIND_UI[k];
          const on = kind === k;
          return (
            <button
              key={k}
              type="button"
              onClick={() => setKind(k)}
              aria-pressed={on}
              className={cn("flex cursor-pointer items-start gap-3 rounded-2xl border-2 bg-card p-4 text-left transition-colors", on ? "border-primary shadow-[0_10px_30px_-16px_rgb(0_0_0/0.4)]" : "border-transparent hover:border-primary/40")}
            >
              <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", ui.tone)}><ui.icon className="size-5" /></span>
              <span className="min-w-0">
                <span className="block font-semibold">{EXAM_KINDS[k].label}</span>
                <span className="block text-xs text-muted-foreground">{ui.blurb}</span>
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <span className="text-sm font-medium">{kind === "final" ? "Programme of" : "Course"}</span>
        <Select value={selected} onValueChange={(c) => setCourseId(c as Id<"courses">)}>
          <SelectTrigger className="w-full min-w-0 sm:w-[28rem] [&>span]:truncate" aria-label="Course"><SelectValue /></SelectTrigger>
          <SelectContent>
            {levels.map((l) => (
              <SelectGroup key={l}>
                <SelectLabel>{levelName(l)}</SelectLabel>
                {courses.filter((c) => c.level === l).map((c) => <SelectItem key={c._id} value={c._id}>{c.title}</SelectItem>)}
              </SelectGroup>
            ))}
          </SelectContent>
        </Select>
        {kind === "final" && <span className="text-xs text-muted-foreground">Final exams cover every course in the programme.</span>}
      </div>

      <QuestionBank key={`${selected}-${kind}`} courseId={selected} kind={kind} />
    </div>
  );
}

export default function ExamsTab() {
  const { isAdmin } = useViewer();
  return (
    <Tabs defaultValue="list" className="space-y-5">
      <div className="space-y-1">
        <h2 className="text-2xl font-semibold">Exams</h2>
        <p className="text-sm text-muted-foreground">Every course has class work, an assignment, and a final exam at the end of the curriculum. Nothing reaches students until an admin opens it.</p>
      </div>
      <TabsList>
        <TabsTrigger value="list">Open and close</TabsTrigger>
        <TabsTrigger value="setup">Questions and setup</TabsTrigger>
        <TabsTrigger value="marking">Marking</TabsTrigger>
      </TabsList>
      <TabsContent value="list"><ExamList isAdmin={isAdmin} /></TabsContent>
      <TabsContent value="setup"><Setup /></TabsContent>
      <TabsContent value="marking"><EssayMarking /></TabsContent>
    </Tabs>
  );
}
