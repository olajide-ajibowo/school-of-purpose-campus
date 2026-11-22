import { useNavigate } from "react-router-dom";
import { ClipboardCheck, GraduationCap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button.tsx";
import { cn } from "@/lib/utils.ts";

type Props = {
  highlight?: "lecturer" | "blueprint" | "both";
  // The student's own words from this conversation, offered for the Blueprint.
  myWords: string;
  compact?: boolean;
};

// Two clear ways forward: a human lecturer, or the student's own Prophetic Blueprint.
export default function NextSteps({ highlight, myWords, compact }: Props) {
  const navigate = useNavigate();

  const toBlueprint = async () => {
    try {
      if (myWords.trim()) {
        await navigator.clipboard.writeText(myWords);
        toast.success("Your reflections are copied. Paste them into the Blueprint step you want.");
      }
    } catch {
      toast.message("Opening your Blueprint. Copy your reflections from the chat if you need them.");
    }
    navigate("/blueprint");
  };

  const lecturer = highlight === "lecturer" || highlight === "both";
  const blueprint = highlight === "blueprint" || highlight === "both";

  return (
    <div className={cn("flex flex-wrap gap-2", !compact && "pt-1")}>
      <Button size="sm" variant={lecturer ? "default" : "secondary"} className="rounded-full" onClick={() => navigate("/bowo/profile?tab=lecturer")}>
        <GraduationCap className="size-4" /> Talk to a lecturer
      </Button>
      <Button size="sm" variant={blueprint ? "default" : "secondary"} className="rounded-full" onClick={toBlueprint}>
        <ClipboardCheck className="size-4" /> Take this to my Blueprint
      </Button>
    </div>
  );
}
