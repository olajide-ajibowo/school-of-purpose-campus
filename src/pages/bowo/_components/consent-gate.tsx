import { useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery } from "convex/react";
import { motion } from "motion/react";
import { ShieldCheck } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Skeleton } from "@/components/ui/skeleton.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { useAction } from "@/hooks/use-action.ts";
import BowoOrb from "./bowo-orb.tsx";

const POINTS = [
  "What you type, attach or say is sent to an AI model, through the Hercules AI Gateway, so BOWO AI can reply. The provider may be outside Nigeria.",
  "Your conversations are private to you. Staff only see what you choose to send them.",
  "What you share may touch on your faith and personal life. You decide what to say, and you can delete conversations at any time.",
];

// Shown once, before the first BOWO AI conversation, to collect explicit consent.
export default function BowoConsentGate({ children }: { children: React.ReactNode }) {
  const status = useQuery(api.bowo.consent.status, {});
  const accept = useAction(useMutation(api.bowo.consent.accept));
  const [ticked, setTicked] = useState(false);

  if (status === undefined) return <Skeleton className="h-96 rounded-3xl" />;
  if (status.consentedAt) return <>{children}</>;

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: "easeOut" }}
      className="mx-auto max-w-xl space-y-5 rounded-3xl border bg-card p-6 shadow-sm sm:p-8"
    >
      <div className="flex flex-col items-center gap-3 text-center">
        <BowoOrb size="lg" />
        <h1 className="text-balance text-2xl font-semibold sm:text-3xl">Before you talk with BOWO AI</h1>
        <p className="text-sm text-muted-foreground">Please read how your words are used, then agree to continue.</p>
      </div>
      <ul className="space-y-3">
        {POINTS.map((p) => (
          <li key={p} className="flex gap-3 rounded-xl bg-muted/60 p-3 text-sm">
            <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>{p}</span>
          </li>
        ))}
      </ul>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border p-4 has-[[data-state=checked]]:border-primary/50 has-[[data-state=checked]]:bg-primary/5">
        <Checkbox className="mt-0.5" checked={ticked} onCheckedChange={(c) => setTicked(c === true)} />
        <span className="text-sm">
          I consent to BOWO AI processing what I share, including anything about my faith or personal life, as described in the{" "}
          <Link to="/policies/privacy" target="_blank" className="font-medium text-primary underline">Privacy Policy</Link>. I can withdraw this at any time.
        </span>
      </label>
      <Button className="w-full" size="lg" disabled={!ticked || accept.pending} onClick={() => void accept.run({})}>
        {accept.pending ? <><Spinner /> Saving...</> : "Agree and continue"}
      </Button>
    </motion.section>
  );
}
