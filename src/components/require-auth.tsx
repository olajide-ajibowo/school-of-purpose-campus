import { Authenticated, AuthLoading, Unauthenticated, useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@/convex/_generated/api.js";
import { Button } from "@/components/ui/button.tsx";
import { motion } from "motion/react";
import { SignInButton } from "@/components/ui/signin.tsx";
import { Link } from "react-router-dom";
import Brand from "@/components/brand.tsx";

export default function RequireAuth({ children }: { children: React.ReactNode }) {
  return (
    <>
      <AuthLoading>
        {/* Quiet branded placeholder: no coloured blocks flashing between pages. */}
        <div className="flex min-h-[60vh] items-center justify-center">
          <motion.img
            src="/logo.png"
            alt="Loading"
            className="size-12"
            initial={{ opacity: 0.2 }}
            animate={{ opacity: 0.8 }}
            transition={{ duration: 0.9, repeat: Infinity, repeatType: "reverse", ease: "easeInOut" }}
          />
        </div>
      </AuthLoading>
      <Unauthenticated>
        <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-5 p-6 text-center">
          <Brand />
          <h1 className="text-2xl font-semibold tracking-tight">Sign in to enter the campus</h1>
          <p className="text-muted-foreground">
            Your classes, work and Blueprint are waiting for you.
          </p>
          <SignInButton signInText="Sign in or create account" />
          <p className="text-xs text-muted-foreground">
            By continuing you will be asked to accept our <Link className="underline" to="/policies/terms">Terms</Link> and <Link className="underline" to="/policies/privacy">Privacy Policy</Link>.
          </p>
        </div>
      </Unauthenticated>
      <Authenticated><OpenAccount>{children}</OpenAccount></Authenticated>
    </>
  );
}

// An account waiting to be deleted sees this instead of the campus.
function OpenAccount({ children }: { children: React.ReactNode }) {
  const pending = useQuery(api.account.deletion.status, {});
  const { signOut } = useAuthActions();
  if (pending === undefined) return null;
  if (!pending) return <>{children}</>;
  const on = new Date(pending.eraseOn).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
  return (
    <div className="mx-auto flex min-h-[60vh] max-w-md flex-col items-center justify-center gap-4 p-6 text-center">
      <Brand />
      <h1 className="text-2xl font-semibold tracking-tight">This account is closed</h1>
      <p className="text-muted-foreground">You asked us to delete it. Everything will be erased on {on}. Changed your mind? Write to hello@schoolofpurposeglobal.com before then and we will restore it.</p>
      <Button variant="secondary" onClick={() => void signOut()}>Sign out</Button>
    </div>
  );
}
