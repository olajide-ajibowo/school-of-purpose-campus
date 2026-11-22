import { useState } from "react";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { Eye, EyeOff, Pencil, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import type { Doc } from "@/convex/_generated/dataModel.d.ts";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { cn } from "@/lib/utils.ts";
import { sectionLabel } from "../_lib/sections.ts";

export default function ProfileItem({ item, showSection }: { item: Doc<"bowoProfileItems">; showSection?: boolean }) {
  const update = useMutation(api.bowo.profile.update);
  const remove = useMutation(api.bowo.profile.remove);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(item.text);
  const [shown, setShown] = useState(!item.sensitive);
  const ai = item.origin === "ai";

  const save = async () => {
    try {
      await update({ itemId: item._id, text: draft, section: item.section, sensitive: item.sensitive });
      setEditing(false);
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not save");
    }
  };

  return (
    <li className={cn("space-y-2 rounded-2xl border p-3 text-sm", ai ? "border-dashed border-primary/40 bg-primary/5" : "bg-card")}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={ai ? "secondary" : "default"}>{ai ? "BOWO AI observation (tentative)" : "Reported by you"}</Badge>
        {item.sensitive && <Badge variant="secondary">Sensitive</Badge>}
        {showSection && <span className="text-xs text-muted-foreground">{sectionLabel(item.section)}</span>}
      </div>
      {editing ? (
        <div className="space-y-2">
          <Textarea rows={4} value={draft} maxLength={1000} onChange={(e) => setDraft(e.target.value)} aria-label="Edit entry" />
          <div className="flex gap-2">
            <Button size="sm" disabled={!draft.trim()} onClick={save}>Save</Button>
            <Button size="sm" variant="ghost" onClick={() => { setEditing(false); setDraft(item.text); }}>Cancel</Button>
          </div>
        </div>
      ) : shown ? (
        <p className="whitespace-pre-wrap">{item.text}</p>
      ) : (
        <p className="text-muted-foreground">Hidden because you marked it sensitive.</p>
      )}
      {!editing && (
        <div className="flex flex-wrap gap-1">
          {item.sensitive && <Button size="sm" variant="ghost" onClick={() => setShown(!shown)}>{shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}{shown ? "Hide" : "Show"}</Button>}
          <Button size="sm" variant="ghost" onClick={() => setEditing(true)}><Pencil className="size-4" /> Edit</Button>
          <Button size="sm" variant="ghost" onClick={() => { if (window.confirm("Delete this entry?")) void remove({ itemId: item._id }); }}><Trash2 className="size-4" /> Delete</Button>
        </div>
      )}
    </li>
  );
}
