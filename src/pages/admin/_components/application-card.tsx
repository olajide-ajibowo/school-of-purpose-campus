import { useState } from "react";
import FileLink from "@/components/file-viewer/file-link.tsx";
import { useMutation } from "convex/react";
import { BadgeCheck, CalendarClock, Check, ChevronDown, Download, Mail, MessageCircle, Phone, Repeat, RotateCw, UserX, X } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import type { FunctionReturnType } from "convex/server";
import { Badge } from "@/components/ui/badge.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Textarea } from "@/components/ui/textarea.tsx";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible.tsx";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog.tsx";
import { useAction } from "@/hooks/use-action.ts";
import { AGREEMENTS } from "@/convex/lib/admission.ts";
import { cn } from "@/lib/utils.ts";
import { fmtDate, fmtDateTime } from "@/lib/dates.ts";

export type ApplicationItem = FunctionReturnType<typeof api.academics.admission.listByStatus>[number];

// wa.me needs digits only, with the country code and no plus sign.
const waLink = (n: string) => `https://wa.me/${n.replace(/\D/g, "")}`;

const STATUS: Record<ApplicationItem["app"]["status"], { label: string; variant: "default" | "secondary" | "destructive" }> = {
  submitted: { label: "Waiting", variant: "default" },
  approved: { label: "Provisional", variant: "secondary" },
  admitted: { label: "Final admission", variant: "secondary" },
  declined: { label: "Declined", variant: "destructive" },
  withdrawn: { label: "Withdrawn", variant: "destructive" },
};

function Detail({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="break-words text-sm">{value}</p>
    </div>
  );
}

type Letter = NonNullable<ApplicationItem["letters"]["provisional"]>;
const LETTER_NAME: Record<Letter["kind"], string> = { provisional: "Provisional letter", final: "Final letter" };

function LetterRow({ letter, onResend, resending }: { letter: Letter; onResend: () => void; resending: boolean }) {
  const name = LETTER_NAME[letter.kind];
  const text = letter.emailedAt
    ? `${name} ${letter.code} emailed ${fmtDateTime(letter.emailedAt)}`
    : letter.emailError
      ? `${name} ${letter.code} created, but the email could not be sent.`
      : `${name} ${letter.code} is being prepared and emailed...`;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-lg bg-muted/50 px-3 py-2">
      <p className={cn("min-w-0 flex-1 text-xs", letter.emailError && !letter.emailedAt ? "text-destructive" : "text-muted-foreground")}>{text}</p>
      {letter.pdfUrl && (
        <Button asChild size="sm" variant="secondary">
          <FileLink url={letter.pdfUrl} name={name} kind="pdf"><Download className="size-4" /> View</FileLink>
        </Button>
      )}
      <Button size="sm" variant="ghost" disabled={resending} onClick={onResend}>
        <RotateCw className="size-4" /> Resend
      </Button>
    </div>
  );
}

function FinalDialog({ open, onOpenChange, onConfirm, pending, name }: { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: () => void; pending: boolean; name: string }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Give {name} final admission?</DialogTitle>
          <DialogDescription>Only do this once the interview is done. A signed final admission letter is emailed to the student straight away.</DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button disabled={pending} onClick={onConfirm}><BadgeCheck className="size-4" /> Give final admission</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

type ReasonDialogProps = { open: boolean; onOpenChange: (o: boolean) => void; onConfirm: (reason: string) => void; pending: boolean };

function DeclineDialog({ open, onOpenChange, onConfirm, pending, provisional }: ReasonDialogProps & { provisional: boolean }) {
  const [reason, setReason] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{provisional ? "Decline this provisional admission?" : "Decline this form?"}</DialogTitle>
          <DialogDescription>
            {provisional ? "The student loses their place in the cohort and their provisional letter stops verifying. " : ""}
            They are told by email and in the app, with an option to reapply. A short reason helps them.
          </DialogDescription>
        </DialogHeader>
        <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="For example: this cohort is for church leaders. Please apply for the next foundation cohort." />
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="destructive" disabled={pending} onClick={() => onConfirm(reason)}>Decline and email them</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function WithdrawDialog({ open, onOpenChange, onConfirm, pending, name }: ReasonDialogProps & { name: string }) {
  const [reason, setReason] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Withdraw {name}'s admission?</DialogTitle>
          <DialogDescription>
            Their place in the cohort ends straight away, and their admission letters stop verifying. They are told by email and in the app, with the reason below, and can reapply later.
            Their work so far is kept. You can admit them again from the Withdrawn tab.
          </DialogDescription>
        </DialogHeader>
        <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="The reason the student will see, for example: we did not receive your confirmation after several reminders." />
        <DialogFooter>
          <Button variant="ghost" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button variant="destructive" disabled={pending || !reason.trim()} onClick={() => onConfirm(reason)}><UserX className="size-4" /> Withdraw admission</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default function ApplicationCard({ item, showCohort }: { item: ApplicationItem; showCohort?: boolean }) {
  const { app, letters, cohortName, interview } = item;
  const [open, setOpen] = useState(false);
  const [declining, setDeclining] = useState(false);
  const [finalising, setFinalising] = useState(false);
  const [withdrawing, setWithdrawing] = useState(false);
  const withdraw = useMutation(api.academics.admission.withdraw);
  const withdrawAction = useAction((reason: string) => withdraw({ applicationId: app._id, reason }), "Admission withdrawn. The student has been emailed.");
  const approve = useMutation(api.academics.admission.approve);
  const admitFinal = useMutation(api.academics.admission.admitFinal);
  const decline = useMutation(api.academics.admission.decline);
  const resend = useMutation(api.academics.admission.resendLetter);
  const approving = useAction(() => approve({ applicationId: app._id }), "Provisional admission given. The provisional letter is being emailed.");
  const finalAction = useAction(() => admitFinal({ applicationId: app._id }), "Final admission given. The final letter is being emailed.");
  const declineAction = useAction((reason: string) => decline({ applicationId: app._id, reason: reason || undefined }), "Declined. The applicant has been emailed.");
  const resending = useAction((kind: "provisional" | "final") => resend({ applicationId: app._id, kind }), "Sending the letter again");
  const s = STATUS[app.status];

  return (
    <Collapsible open={open} onOpenChange={setOpen} className="rounded-xl border bg-background/60">
      <CollapsibleTrigger className="flex w-full cursor-pointer items-center gap-3 px-3 py-2.5 text-left">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium">{app.fullName}</span>
          <span className="block truncate text-xs text-muted-foreground">
            {showCohort && cohortName ? `${cohortName} · ` : ""}{app.email} · {fmtDate(app._creationTime)}
          </span>
        </span>
        {app.repeatOf && <Badge variant="outline"><Repeat className="size-3" /> Repeating</Badge>}
        {(app.reapplications ?? 0) > 0 && app.status === "submitted" && <Badge variant="outline">Reapplied</Badge>}
        <Badge variant={s.variant}>{s.label}</Badge>
        <ChevronDown className={cn("size-4 shrink-0 transition-transform", open && "rotate-180")} />
      </CollapsibleTrigger>
      <CollapsibleContent className="space-y-4 border-t px-3 py-3">
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" variant="secondary"><a href={`mailto:${app.email}`}><Mail className="size-4" /> Email</a></Button>
          <Button asChild size="sm" variant="secondary"><a href={`tel:${app.phone}`}><Phone className="size-4" /> {app.phone}</a></Button>
          <Button asChild size="sm" variant="secondary"><a href={waLink(app.whatsapp)} target="_blank" rel="noreferrer"><MessageCircle className="size-4" /> WhatsApp</a></Button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <Detail label="Country" value={app.country} />
          <Detail label="Occupation" value={app.occupation} />
          <Detail label="Church" value={app.church} />
          <Detail label="Heard about us" value={app.howHeard} />
          <Detail label="WhatsApp" value={app.whatsapp} />
        </div>
        {app.isAdult === false && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-700 dark:bg-amber-950/40 dark:text-amber-100">
            <p className="font-semibold">Under 18: applying with a parent or guardian's consent</p>
            {app.guardian && (
              <p>
                {app.guardian.name} · <a className="underline" href={`tel:${app.guardian.phone}`}>{app.guardian.phone}</a>
                {app.guardian.email && <> · <a className="underline" href={`mailto:${app.guardian.email}`}>{app.guardian.email}</a></>}
                {" "}· consented {fmtDateTime(app.guardian.consentAt)}
              </p>
            )}
            <p className="mt-1 text-xs">Call the parent or guardian to confirm their consent before giving final admission.</p>
          </div>
        )}
        <Detail label="Other information" value={app.otherInfo} />
        <div>
          <p className="text-xs text-muted-foreground">Agreed on {fmtDateTime(app.agreedAt)}</p>
          <p className="text-sm">{AGREEMENTS.map((a) => a.title).join(" · ")}</p>
        </div>
        <p className="flex items-center gap-1.5 text-sm">
          <CalendarClock className="size-4 shrink-0 text-muted-foreground" />
          {interview ? `Interview booked for ${fmtDateTime(interview.startsAt)} (${interview.durationMinutes} min)` : "No interview booked yet"}
        </p>
        {app.decidedAt && (
          <p className="text-xs text-muted-foreground">
            {app.status === "declined" ? "Declined" : "Provisional admission given"} by {app.decidedByName ?? "an admin"} on {fmtDateTime(app.decidedAt)}
            {app.declineReason ? `: "${app.declineReason}"` : ""}
          </p>
        )}
        {app.repeatOf && (
          <p className="rounded-lg bg-secondary/60 px-3 py-2 text-sm">
            This student did not pass and has asked to repeat the classes with this intake. Approving gives them a place straight away, closes their old place and gives them a fresh set of exam attempts. No letter or interview is needed.
          </p>
        )}
        {(app.reapplications ?? 0) > 0 && app.reappliedAt && (
          <p className="text-xs text-muted-foreground">Reapplied on {fmtDateTime(app.reappliedAt)}{(app.reapplications ?? 0) > 1 ? ` (${app.reapplications} times)` : ""}</p>
        )}
        {app.withdrawnAt && (
          <p className="text-xs text-muted-foreground">Admission withdrawn by {app.withdrawnByName ?? "an admin"} on {fmtDateTime(app.withdrawnAt)}{app.withdrawReason ? `: "${app.withdrawReason}"` : ""}</p>
        )}
        {app.admittedAt && (
          <p className="text-xs text-muted-foreground">Final admission given by {app.admittedByName ?? "an admin"} on {fmtDateTime(app.admittedAt)}</p>
        )}
        {(letters.provisional || letters.final) && (
          <div className="space-y-2">
            {[letters.provisional, letters.final].map((l) => l && (
              <LetterRow key={l.kind} letter={l} resending={resending.pending} onResend={() => void resending.run(l.kind)} />
            ))}
          </div>
        )}
        <div className="flex flex-wrap gap-2">
          {(app.status === "submitted" || app.status === "declined" || app.status === "withdrawn") && (
            <Button size="sm" disabled={approving.pending} onClick={() => void approving.run()}>
              <Check className="size-4" /> {app.repeatOf ? "Approve: repeat the classes" : app.status === "withdrawn" ? "Admit again (provisional)" : "Give provisional admission"}
            </Button>
          )}
          {app.status === "approved" && (
            <Button size="sm" onClick={() => setFinalising(true)}>
              <BadgeCheck className="size-4" /> Interview done: give final admission
            </Button>
          )}
          {(app.status === "submitted" || app.status === "approved") && (
            <Button size="sm" variant="ghost" onClick={() => setDeclining(true)}>
              <X className="size-4" /> {app.status === "approved" ? "Decline after interview" : "Decline"}
            </Button>
          )}
          {(app.status === "approved" || app.status === "admitted") && (
            <Button size="sm" variant="ghost" className="text-destructive hover:text-destructive" onClick={() => setWithdrawing(true)}>
              <UserX className="size-4" /> Withdraw admission
            </Button>
          )}
        </div>
      </CollapsibleContent>
      <WithdrawDialog
        open={withdrawing}
        onOpenChange={setWithdrawing}
        name={app.fullName}
        pending={withdrawAction.pending}
        onConfirm={async (reason) => {
          if (await withdrawAction.run(reason)) setWithdrawing(false);
        }}
      />
      <DeclineDialog
        provisional={app.status === "approved"}
        open={declining}
        onOpenChange={setDeclining}
        pending={declineAction.pending}
        onConfirm={async (reason) => {
          if (await declineAction.run(reason)) setDeclining(false);
        }}
      />
      <FinalDialog
        open={finalising}
        onOpenChange={setFinalising}
        name={app.fullName}
        pending={finalAction.pending}
        onConfirm={async () => {
          if (await finalAction.run()) setFinalising(false);
        }}
      />
    </Collapsible>
  );
}
