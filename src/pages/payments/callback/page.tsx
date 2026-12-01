import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Authenticated, AuthLoading, Unauthenticated, useAction, useQuery } from "convex/react";
import { motion } from "motion/react";
import { CheckCircle2, Clock, Download, SearchCheck, XCircle } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import { formatMoney } from "@/convex/lib/pricing.ts";
import { Button } from "@/components/ui/button.tsx";
import { Spinner } from "@/components/ui/spinner.tsx";
import { SignInButton } from "@/components/ui/signin.tsx";

type Tone = { icon: typeof CheckCircle2; title: string; body: string; ring: string };

function StatusCard({ tone, children }: { tone: Tone; children?: React.ReactNode }) {
  const Icon = tone.icon;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="mx-auto flex max-w-md flex-col items-center gap-4 rounded-3xl border border-foreground/10 bg-card p-8 text-center shadow-lg"
    >
      <span className={`grid size-16 place-items-center rounded-full ${tone.ring}`}><Icon className="size-8" /></span>
      <h1 className="text-2xl font-semibold">{tone.title}</h1>
      <p className="text-sm text-muted-foreground">{tone.body}</p>
      {children}
    </motion.div>
  );
}

function Checking({ reference }: { reference: string }) {
  const confirm = useAction(api.payments.checkout.confirm);
  const status = useQuery(api.payments.student.paymentStatus, { reference });
  const [checked, setChecked] = useState(false);
  const asked = useRef(false);

  // Ask Paystack once when the page opens; the live status below updates by itself after that.
  useEffect(() => {
    if (asked.current) return;
    asked.current = true;
    confirm({ reference })
      .catch(() => null)
      .finally(() => setChecked(true));
  }, [confirm, reference]);

  if (status === undefined || (!checked && status?.status === "pending")) {
    return (
      <StatusCard tone={{ icon: SearchCheck, title: "Checking your payment", body: "This takes a few seconds. Please keep this page open.", ring: "bg-primary/10 text-primary" }}>
        <Spinner />
      </StatusCard>
    );
  }
  if (status === null) {
    return <StatusCard tone={{ icon: XCircle, title: "Payment not found", body: "We could not find this payment on your account. If money left your account, contact the school with your bank statement.", ring: "bg-muted text-muted-foreground" }}><Button asChild variant="secondary"><Link to="/payments">My payments</Link></Button></StatusCard>;
  }
  const amount = formatMoney(status.amount, status.currency);
  if (status.status === "success") {
    return (
      <StatusCard tone={{ icon: CheckCircle2, title: "Payment successful", body: `Thank you. ${amount} for ${status.programmeTitle} is confirmed, and your receipt is on its way by email.`, ring: "bg-accent/30 text-accent-foreground" }}>
        <div className="flex w-full flex-col gap-2">
          {status.forCertificate ? (
            <Button asChild size="lg"><Link to="/results">See my certificate</Link></Button>
          ) : (
            <Button asChild size="lg"><Link to="/learn">Start learning</Link></Button>
          )}
          {status.receiptUrl ? (
            <Button asChild variant="secondary"><a href={status.receiptUrl} target="_blank" rel="noreferrer"><Download className="size-4" /> Download receipt</a></Button>
          ) : (
            <Button asChild variant="secondary"><Link to="/payments">My payments</Link></Button>
          )}
        </div>
      </StatusCard>
    );
  }
  if (status.needsReview) {
    return <StatusCard tone={{ icon: Clock, title: "Being checked by the school", body: "Paystack's record did not exactly match this fee, so a member of staff will check it and open your lessons. You do not need to pay again.", ring: "bg-chart-4/20 text-foreground" }}><Button asChild variant="secondary"><Link to="/payments">My payments</Link></Button></StatusCard>;
  }
  if (status.status === "pending") {
    return <StatusCard tone={{ icon: Clock, title: "Payment still processing", body: "Transfers and USSD can take a few minutes. We check again automatically, and your lessons open as soon as it is confirmed.", ring: "bg-primary/10 text-primary" }}><Button asChild variant="secondary"><Link to="/payments">My payments</Link></Button></StatusCard>;
  }
  return (
    <StatusCard tone={{ icon: XCircle, title: "Payment not completed", body: "No money was taken for this attempt. You can try again whenever you are ready.", ring: "bg-destructive/10 text-destructive" }}>
      <Button asChild><Link to="/payments">Try again</Link></Button>
    </StatusCard>
  );
}

// Where Paystack sends the student back. Access only opens after the server checks with Paystack.
export default function PaymentCallbackPage() {
  const [params] = useSearchParams();
  const reference = params.get("reference") ?? params.get("trxref") ?? "";
  return (
    <div className="py-10">
      <AuthLoading><div className="flex justify-center"><Spinner /></div></AuthLoading>
      <Unauthenticated>
        <StatusCard tone={{ icon: SearchCheck, title: "Sign in to see your payment", body: "Sign in with the account you paid from.", ring: "bg-primary/10 text-primary" }}><SignInButton /></StatusCard>
      </Unauthenticated>
      <Authenticated>
        {reference ? <Checking reference={reference} /> : <StatusCard tone={{ icon: XCircle, title: "No payment reference", body: "Open My payments to see your payments.", ring: "bg-muted text-muted-foreground" }}><Button asChild variant="secondary"><Link to="/payments">My payments</Link></Button></StatusCard>}
      </Authenticated>
    </div>
  );
}
