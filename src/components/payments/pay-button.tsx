import { useState } from "react";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { Button } from "@/components/ui/button.tsx";
import PayDialog from "./pay-dialog.tsx";

type Props = React.ComponentProps<typeof Button> & { cohortId: Id<"cohorts"> };

// A button that opens the pay window for a cohort.
export default function PayButton({ cohortId, children, ...button }: Props) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button {...button} onClick={() => setOpen(true)}>{children}</Button>
      <PayDialog cohortId={cohortId} open={open} onOpenChange={setOpen} />
    </>
  );
}
