import { useMutation, useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { useFields } from "../_lib/use-fields.ts";

export default function AnnouncementsTab() {
  const list = useQuery(api.announcements.list, {});
  const create = useMutation(api.announcements.create);
  const remove = useMutation(api.announcements.remove);
  const f = useFields({ title: "", body: "" });
  const { run, pending } = useAction(() => create(f.values), "Posted");
  return (
    <div className="space-y-4">
      <form
        className="space-y-2 rounded-2xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-5"
        onSubmit={async (e) => {
          e.preventDefault();
          if (await run()) f.reset();
        }}
      >
        <Input required placeholder="Title" value={f.values.title} onChange={f.set("title")} />
        <Textarea required placeholder="Message to all students" value={f.values.body} onChange={f.set("body")} />
        <Button type="submit" disabled={pending}>Post announcement</Button>
      </form>
      {list === undefined ? <Skeleton className="h-16 w-full" /> : list.map((a) => (
        <div key={a._id} className="flex items-start justify-between gap-3 rounded-xl border border-foreground/10 bg-card/60 shadow-[0_1px_2px_rgb(0_0_0/0.05),0_8px_24px_-10px_rgb(0_0_0/0.2),0_28px_56px_-28px_rgb(0_0_0/0.25)] backdrop-blur-xl p-4">
          <div>
            <p className="font-medium">{a.title}</p>
            <p className="text-sm text-muted-foreground">{a.body}</p>
          </div>
          <Button size="sm" variant="ghost" onClick={() => remove({ announcementId: a._id })}>Delete</Button>
        </div>
      ))}
    </div>
  );
}
