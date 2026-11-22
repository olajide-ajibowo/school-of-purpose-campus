import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { LEVELS, levelName } from "@/lib/levels.ts";

export default function CourseDetailsDialog({ course, onClose }: { course: Doc<"courses">; onClose: () => void }) {
  const update = useMutation(api.academics.catalog.updateCourse);
  const [title, setTitle] = useState(course.title);
  const [level, setLevel] = useState(String(course.level));
  const [outcome, setOutcome] = useState(course.outcome);
  const [description, setDescription] = useState(course.description);
  const { run, pending } = useAction(
    () => update({ courseId: course._id, title: title.trim(), level: Number(level), outcome: outcome.trim(), description: description.trim() }),
    "Course details saved",
  );
  return (
    <Dialog open onOpenChange={(o) => { if (!o) onClose(); }}>
      <DialogContent className="max-h-[92dvh] overflow-y-auto">
        <DialogHeader><DialogTitle>Course details</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="course-title">Course title</Label>
            <Input id="course-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Stage</Label>
            <Select value={level} onValueChange={setLevel}>
              <SelectTrigger aria-label="Stage"><SelectValue /></SelectTrigger>
              <SelectContent>{LEVELS.map((l) => <SelectItem key={l} value={String(l)}>{levelName(l)} (Level {l})</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="course-outcome">What students will achieve</Label>
            <Input id="course-outcome" value={outcome} onChange={(e) => setOutcome(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="course-desc">Short description</Label>
            <Textarea id="course-desc" value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>
        </div>
        <DialogFooter className="gap-2 sm:gap-0">
          <Button variant="ghost" onClick={onClose}>Cancel</Button>
          <Button disabled={pending || !title.trim()} onClick={async () => { if (await run()) onClose(); }}>Save details</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
