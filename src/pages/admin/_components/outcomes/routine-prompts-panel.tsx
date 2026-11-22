import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { useAction } from "@/hooks/use-action.ts";

type Prompt = FunctionReturnType<typeof api.journey.routine.prompts>[number];

function PromptRow({ p }: { p: Prompt }) {
  const set = useMutation(api.journey.routine.setPrompt);
  const [value, setValue] = useState(p.prompt);
  const { run, pending } = useAction(() => set({ slot: p.slot, prompt: value }), "Prompt saved");
  return (
    <li className="grid gap-2 rounded-xl border border-border/70 bg-card p-3 sm:grid-cols-[120px_1fr_auto] sm:items-start">
      <p className="pt-2 text-sm font-semibold">{p.label}</p>
      <Textarea rows={2} placeholder={p.fallback} value={value} onChange={(e) => setValue(e.target.value)} />
      <Button size="sm" variant="secondary" onClick={() => run()} disabled={pending || value === p.prompt}>Save</Button>
    </li>
  );
}

export default function RoutinePromptsPanel() {
  const rows = useQuery(api.journey.routine.prompts, {});
  return (
    <div className="space-y-3">
      <p className="text-sm text-muted-foreground">The question students see at each check-in. Leave a box empty to use the default shown in grey.</p>
      {rows === undefined ? (
        <div className="space-y-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
      ) : (
        <ul className="space-y-2">{rows.map((p) => <PromptRow key={p.slot} p={p} />)}</ul>
      )}
    </div>
  );
}
