import { useState } from "react";
import { useAction as useConvexAction } from "convex/react";
import { CheckCircle2, PlugZap, XCircle } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { errorMessage } from "@/hooks/use-action.ts";
import { cn } from "@/lib/utils.ts";

type Result = { ok: true; activeRooms: number } | { ok: false; problem: string };

// Lets staff confirm the live classroom keys work before the first real class.
export default function ClassroomHealth() {
  const check = useConvexAction(api.live.token.checkConnection);
  const [result, setResult] = useState<Result | null>(null);
  const [pending, setPending] = useState(false);

  const run = async () => {
    setPending(true);
    try {
      setResult(await check({}));
    } catch (e) {
      setResult({ ok: false, problem: errorMessage(e) });
    } finally {
      setPending(false);
    }
  };

  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-foreground/10 bg-card/60 p-5 backdrop-blur-xl sm:flex-row sm:items-center">
      <div className="flex min-w-0 flex-1 items-start gap-3">
        <PlugZap className="mt-0.5 size-5 shrink-0 text-primary" />
        <div className="min-w-0">
          <p className="font-medium">Live classroom connection</p>
          {!result && <p className="text-sm text-muted-foreground">Check that video classes are switched on before your first class.</p>}
          {result && (
            <p className={cn("flex items-start gap-1.5 text-sm", result.ok ? "text-emerald-600 dark:text-emerald-400" : "text-destructive")} role="status">
              {result.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <XCircle className="mt-0.5 size-4 shrink-0" />}
              {result.ok
                ? `Connected. Classes are ready${result.activeRooms ? ` (${result.activeRooms} class${result.activeRooms > 1 ? "es" : ""} live right now)` : ""}.`
                : result.problem}
            </p>
          )}
        </div>
      </div>
      <Button size="sm" variant="secondary" onClick={() => void run()} disabled={pending}>
        {pending && <Spinner />} Check connection
      </Button>
    </div>
  );
}
