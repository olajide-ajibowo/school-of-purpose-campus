import { useState } from "react";
import { useMutation, useQuery } from "convex/react";
import { ConvexError } from "convex/values";
import { AlertTriangle, Download, Sparkles, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useViewer } from "@/hooks/use-viewer.ts";

import { MIN_ANSWERS_FOR_AVATAR } from "@/convex/blueprintExperience/questions.ts";

type Props = { answeredCount: number; onEdit: () => void; onStory: () => void };

const errorText = (e: unknown) => (e instanceof ConvexError ? (e.data as { message: string }).message : "Something went wrong. Please try again.");

// Shows the generated visual, or the button to create one, with loading, error and success states.
export default function AvatarPanel({ answeredCount, onEdit, onStory }: Props) {
  const exp = useQuery(api.blueprintExperience.experience.mine, {});
  const start = useMutation(api.blueprintExperience.experience.startAvatar);
  const remove = useMutation(api.blueprintExperience.experience.removeMine);
  const { viewer } = useViewer();
  const [starting, setStarting] = useState(false);
  const [exporting, setExporting] = useState(false);

  const exportPdf = async () => {
    if (!exp) return;
    setExporting(true);
    try {
      const { downloadExperienceSummary } = await import("./summary-pdf.ts");
      await downloadExperienceSummary({ name: viewer?.name ?? "Student", answers: exp.answers, avatarUrl: exp.avatarUrl, story: exp.story });
    } catch {
      toast.error("The summary could not be created. Please try again.");
    } finally {
      setExporting(false);
    }
  };

  const wipe = async () => {
    if (!window.confirm("Delete all your answers and your visual? This cannot be undone.")) return;
    try {
      await remove({});
      toast.success("Your reflection was deleted.");
    } catch (e) {
      toast.error(errorText(e));
    }
  };

  const generate = async () => {
    setStarting(true);
    try {
      await start({});
      toast.success("Creating your visual. This usually takes under a minute.");
    } catch (e) {
      toast.error(errorText(e));
    } finally {
      setStarting(false);
    }
  };

  if (exp === undefined) return <Skeleton className="aspect-square w-full max-w-sm rounded-2xl" />;
  const status = exp?.avatarStatus ?? "none";
  const generating = status === "generating";
  const enough = answeredCount >= MIN_ANSWERS_FOR_AVATAR;

  return (
    <div className="space-y-4">
      <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-2xl border bg-muted">
        {exp?.avatarUrl && <img src={exp.avatarUrl} alt="A symbolic visual generated from your answers" className="size-full object-cover" />}
        {generating && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-primary/80 p-6 text-center text-primary-foreground backdrop-blur-sm">
            <Spinner className="size-8" />
            <p className="font-serif text-lg">Drawing your journey</p>
            <p className="text-xs opacity-80">Please keep this page open.</p>
          </div>
        )}
        {!exp?.avatarUrl && !generating && (
          <div className="flex size-full flex-col items-center justify-center gap-2 p-6 text-center text-muted-foreground">
            <Sparkles className="size-8 text-primary" />
            <p className="text-sm">Your visual will appear here.</p>
          </div>
        )}
      </div>

      {status === "failed" && (
        <p className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/5 p-3 text-sm">
          <AlertTriangle className="mt-0.5 size-4 shrink-0 text-destructive" />
          {exp?.avatarError ?? "We could not create your visual."}
        </p>
      )}

      <div className="flex flex-wrap justify-center gap-2">
        <Button onClick={generate} disabled={!enough || generating || starting || (exp?.avatarsLeft ?? 5) === 0}>
          {starting ? <Spinner /> : <Sparkles className="size-4" />}
          {exp?.avatarUrl ? "Create a new version" : status === "failed" ? "Try again" : "Create my visual"}
        </Button>
        <Button variant="secondary" onClick={onEdit}>Review my answers</Button>
        <Button variant="secondary" onClick={onStory} disabled={!enough}>Walk my story</Button>
      </div>
      {exp && (
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="secondary" size="sm" onClick={exportPdf} disabled={exporting}>{exporting ? <Spinner /> : <Download className="size-4" />} Download summary</Button>
          <Button variant="ghost" size="sm" onClick={wipe}><Trash2 className="size-4" /> Delete my reflection</Button>
        </div>
      )}
      {!enough && <p className="text-center text-xs text-muted-foreground">Answer at least {MIN_ANSWERS_FOR_AVATAR} questions to create your visual.</p>}
      {exp && <p className="text-center text-xs text-muted-foreground">{exp.avatarsLeft} visual{exp.avatarsLeft === 1 ? "" : "s"} left. Each one uses Hercules Cloud credits.</p>}
      <p className="mx-auto max-w-sm text-center text-xs text-muted-foreground">
        This picture is generated by AI from your answers, as a symbol for reflection. It is not a prophecy or a statement of what God has said about you. It uses no face, and does not assume your gender, age or profession.
      </p>
    </div>
  );
}
