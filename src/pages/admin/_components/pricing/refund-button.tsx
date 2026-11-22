import { useState } from "react";
import { useMutation } from "convex/react";
import { Undo2 } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { Id } from "@/convex/_generated/dataModel.d.ts";
import { formatMoney, type Currency } from "@/convex/lib/pricing.ts";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog.tsx";
import { useAction } from "@/hooks/use-action.ts";

type Props = { paymentId: Id<"payments">; amount: number; currency: Currency; studentName: string };

// Records a refund already sent from Paystack or the bank, and closes the lessons it paid for.
export default function RefundButton({ paymentId, amount, currency, studentName }: Props) {
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const refund = useMutation(api.payments.admin.recordRefund);
  const save = useAction(async () => {
    await refund({ paymentId, note });
    setOpen(false);
  }, "Refund recorded and access removed");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="ghost" className="h-7 px-2 text-xs"><Undo2 className="size-3.5" /> Refund</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Record a refund of {formatMoney(amount, currency)}</DialogTitle>
          <DialogDescription>
            First send the money back from the Paystack dashboard (Transactions, then Refund) or your bank. Recording it here marks the payment refunded and closes {studentName}&apos;s lessons. Their work is kept.
          </DialogDescription>
        </DialogHeader>
        <Textarea placeholder="Reason, e.g. Withdrew in week 1, refunded on Paystack 3 Nov" value={note} onChange={(e) => setNote(e.target.value)} />
        <DialogFooter>
          <Button variant="secondary" onClick={() => setOpen(false)}>Cancel</Button>
          <Button variant="destructive" disabled={save.pending || note.trim().length < 3} onClick={() => void save.run()}>Record refund</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
