import { useState } from "react";
import { useMutation } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { formatBooks, formatScriptures, parseBooks, parseScriptures } from "@/convex/lib/curriculum.ts";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { useAction } from "@/hooks/use-action.ts";

// Edits a coded lesson's title and its three study fields, typed the same way the curriculum document writes them.
export default function UnitDialog({ unit, open, onOpenChange }: { unit: Doc<"units">; open: boolean; onOpenChange: (open: boolean) => void }) {
  const update = useMutation(api.academics.structure.updateUnit);
  const [title, setTitle] = useState(unit.title);
  const [learn, setLearn] = useState(unit.learn);
  const [books, setBooks] = useState(formatBooks(unit.books));
  const [scriptures, setScriptures] = useState(formatScriptures(unit.scriptures));
  const { run, pending } = useAction(
    () => update({ unitId: unit._id, title, learn, books: parseBooks(books), scriptures: parseScriptures(scriptures) }),
    "Lesson details saved",
  );
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Lesson {unit.code}</DialogTitle>
          <DialogDescription>Video and notes files are added on the course content page.</DialogDescription>
        </DialogHeader>
        <form
          id="unit-form"
          className="grid gap-4"
          onSubmit={async (e) => {
            e.preventDefault();
            if (await run()) onOpenChange(false);
          }}
        >
          <div className="grid gap-1.5">
            <Label htmlFor="unit-title">Title</Label>
            <Input id="unit-title" required value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="unit-learn">What you'll learn</Label>
            <Textarea id="unit-learn" rows={3} value={learn} onChange={(e) => setLearn(e.target.value)} />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="unit-books">From the books</Label>
            <Textarea id="unit-books" rows={2} placeholder="PB ch 14; EIBP Preface, ch 1" value={books} onChange={(e) => setBooks(e.target.value)} />
            <p className="text-xs text-muted-foreground">Separate with semicolons. Start with PB, EIBP, FIB, RER or B25 and students see the full book name.</p>
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="unit-scriptures">Key scriptures</Label>
            <Textarea id="unit-scriptures" rows={2} placeholder="Jer 1:5; Eph 2:10" value={scriptures} onChange={(e) => setScriptures(e.target.value)} />
            <p className="text-xs text-muted-foreground">Separate with semicolons. Add * after a verse that is not approved yet. Students will not see it.</p>
          </div>
        </form>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="unit-form" disabled={pending}>Save</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
