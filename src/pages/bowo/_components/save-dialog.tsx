import { useState } from "react";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { BookmarkPlus } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog.tsx";
import { Label } from "@/components/ui/label.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select.tsx";
import { SECTIONS, type SectionId } from "../_lib/sections.ts";

type Props = { text: string; origin: "user" | "ai"; conversationId: Id<"bowoConversations"> };

// Nothing reaches the profile until the student confirms here. They can trim the wording first.
export default function SaveDialog({ text, origin, conversationId }: Props) {
  const add = useMutation(api.bowo.profile.add);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(text);
  const [section, setSection] = useState<SectionId>(origin === "ai" ? "patterns" : "experiences");
  const [sensitive, setSensitive] = useState(false);
  const [busy, setBusy] = useState(false);

  const save = async () => {
    setBusy(true);
    try {
      await add({ section, text: draft, origin, sensitive, conversationId });
      toast.success("Saved to your profile");
      setOpen(false);
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not save");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => { setOpen(o); if (o) setDraft(text.slice(0, 1000)); }}>
      <DialogTrigger asChild>
        <button type="button" className="inline-flex cursor-pointer items-center gap-1 text-xs opacity-70 hover:opacity-100"><BookmarkPlus className="size-3.5" /> Save to my profile</button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Save to my profile</DialogTitle>
          <DialogDescription>
            {origin === "ai" ? "This is a tentative observation from BOWO AI, not a fact about you. It will be labelled that way. Edit it so it is true to you." : "This is what you shared. Edit it if you wish."}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <Textarea rows={5} value={draft} maxLength={1000} onChange={(e) => setDraft(e.target.value)} aria-label="Text to save" />
          <div className="space-y-1">
            <Label>Section</Label>
            <Select value={section} onValueChange={(x) => setSection(x as SectionId)}>
              <SelectTrigger aria-label="Section"><SelectValue /></SelectTrigger>
              <SelectContent>{SECTIONS.map((s) => <SelectItem key={s.id} value={s.id}>{s.label}</SelectItem>)}</SelectContent>
            </Select>
          </div>
          <label className="flex cursor-pointer items-start gap-2 text-sm">
            <Checkbox checked={sensitive} onCheckedChange={(c) => setSensitive(c === true)} className="mt-0.5" />
            <span>This is sensitive or painful. Mark it so it is hidden until I choose to show it.</span>
          </label>
          <p className="text-xs text-muted-foreground">Only you can see your profile. It is never shared with a lecturer unless you choose to.</p>
          <Button disabled={busy || !draft.trim()} onClick={save}>{busy ? "Saving..." : "Save"}</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
