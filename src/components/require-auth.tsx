import { Authenticated, AuthLoading, Unauthenticated } from "convex/react";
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
      <Authenticated>{children}</Authenticated>
    </>
  );
}
