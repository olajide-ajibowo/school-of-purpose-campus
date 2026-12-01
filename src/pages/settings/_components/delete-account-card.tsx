import { useState } from "react";
import { useMutation } from "convex/react";
import { ConvexError } from "convex/values";
import { useAuthActions } from "@convex-dev/auth/react";
import { Trash2 } from "lucide-react";
import { toast } from "sonner";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { Checkbox } from "@/components/ui/checkbox.tsx";
import { Input } from "@/components/ui/input.tsx";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from "@/components/ui/alert-dialog.tsx";

export default function DeleteAccountCard({ className, isStaff }: { className?: string; isStaff: boolean }) {
  const request = useMutation(api.account.deletion.request);
  const { signOut } = useAuthActions();
  const [confirm, setConfirm] = useState("");
  const [removeCertificate, setRemoveCertificate] = useState(false);
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    setBusy(true);
    try {
      await request({ confirm, removeCertificate });
      toast.success("Your account is closed. It will be erased in 14 days.");
      await signOut().catch(() => {});
      window.location.assign("/");
    } catch (e) {
      toast.error(e instanceof ConvexError ? (e.data as { message: string }).message : "Could not delete your account. Please try again.");
      setBusy(false);
    }
  };

  return (
    <section className={className}>
      <h2 className="text-lg font-semibold">Delete my account</h2>
      {isStaff ? (
        <p className="mt-1 text-sm text-muted-foreground">Staff accounts are closed by an administrator. Please contact the school.</p>
      ) : (
        <>
          <p className="mt-1 text-sm text-muted-foreground">
            This closes your account straight away and signs you out everywhere. After 14 days we erase your profile, BOWO conversations,
            Blueprint, posts, messages, class history and exam answers. Changed your mind within the 14 days? Write to hello@schoolofpurposeglobal.com
            and we will restore it. Payment receipts are kept, because the law requires financial records.
          </p>
          <AlertDialog onOpenChange={(open) => { if (!open) { setConfirm(""); setRemoveCertificate(false); } }}>
            <AlertDialogTrigger asChild>
              <Button variant="destructive" className="mt-4"><Trash2 className="size-4" /> Delete my account</Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Delete your account?</AlertDialogTitle>
                <AlertDialogDescription>
                  You will be signed out now. Everything you have on the campus is erased after 14 days, and it cannot be brought back after that.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <label className="flex cursor-pointer items-start gap-3 text-sm">
                <Checkbox checked={removeCertificate} onCheckedChange={(c) => setRemoveCertificate(c === true)} className="mt-0.5" />
                <span>Also remove any certificate I have been awarded. Nobody will be able to verify it after that.</span>
              </label>
              <div className="space-y-1.5">
                <label htmlFor="confirm-delete" className="text-sm font-medium">Type DELETE to confirm</label>
                <Input id="confirm-delete" value={confirm} onChange={(e) => setConfirm(e.target.value)} autoComplete="off" />
              </div>
              <AlertDialogFooter>
                <AlertDialogCancel disabled={busy}>Keep my account</AlertDialogCancel>
                <Button variant="destructive" disabled={busy || confirm.trim().toUpperCase() !== "DELETE"} onClick={submit}>
                  {busy ? "Deleting..." : "Delete my account"}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </>
      )}
    </section>
  );
}
