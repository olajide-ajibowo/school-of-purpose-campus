import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useAuthActions } from "@convex-dev/auth/react";
import { useConvexAuth, useMutation, useQuery } from "convex/react";
import { Loader2 } from "lucide-react";
import { api } from "@/convex/_generated/api.js";
import Brand from "@/components/brand.tsx";
import { Button } from "@/components/ui/button.tsx";
import { Input } from "@/components/ui/input.tsx";
import { Label } from "@/components/ui/label.tsx";

type Step = "signin" | "signup" | "verify" | "forgot" | "reset";

// Turns the sign-in library's error codes into plain words.
function explain(err: unknown, step: Step): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (/InvalidAccountId/i.test(raw)) return "We could not find an account with that email. If you joined before, choose “Create account” with the same email: your progress will be kept.";
  if (/InvalidSecret/i.test(raw)) return "That password is not right. Try again, or choose “Forgot password”.";
  if (/already exists/i.test(raw)) return "An account with this email already exists. Sign in instead, or choose “Forgot password”.";
  if (/TooManyFailedAttempts/i.test(raw)) return "Too many tries. Please wait a few minutes and try again.";
  if (/at least 8 characters/i.test(raw)) return "Use at least 8 characters for your password.";
  if (/valid email/i.test(raw)) return "Enter a valid email address.";
  if (step === "verify" || step === "reset") return "That code did not work. Check the latest email from us and try again.";
  return "Something went wrong. Please try again.";
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" className="size-4" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export default function SignInPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const next = params.get("next")?.startsWith("/") ? params.get("next")! : "/dashboard";
  const { signIn } = useAuthActions();
  const { isAuthenticated } = useConvexAuth();
  const enter = useMutation(api.users.updateCurrentUser);
  const options = useQuery(api.authOptions.providers);

  const [step, setStep] = useState<Step>(params.get("mode") === "signup" ? "signup" : "signin");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Once signed in, set up the account and go where the person was heading.
  useEffect(() => {
    if (!isAuthenticated) return;
    void enter()
      .catch(() => null)
      .then(() => navigate(next, { replace: true }));
  }, [isAuthenticated, enter, navigate, next]);

  const go = (s: Step) => {
    setStep(s);
    setError(null);
    setNotice(null);
    setCode("");
  };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const em = email.trim().toLowerCase();
      if (step === "signin") {
        const r = await signIn("password", { flow: "signIn", email: em, password });
        if (!r.signingIn) {
          setNotice(`We sent an 8-digit code to ${em} to confirm your email.`);
          setStep("verify");
        }
      } else if (step === "signup") {
        await signIn("password", { flow: "signUp", email: em, password, name: name.trim() });
        setNotice(`We sent an 8-digit code to ${em}. Enter it below to finish.`);
        setStep("verify");
      } else if (step === "verify") {
        await signIn("password", { flow: "email-verification", email: em, code: code.trim() });
      } else if (step === "forgot") {
        await signIn("password", { flow: "reset", email: em });
        setNotice(`If ${em} has an account, we sent it an 8-digit code.`);
        setStep("reset");
      } else if (step === "reset") {
        await signIn("password", { flow: "reset-verification", email: em, code: code.trim(), newPassword: password });
      }
    } catch (err) {
      setError(explain(err, step));
    } finally {
      setBusy(false);
    }
  }

  const titles: Record<Step, [string, string]> = {
    signin: ["Welcome back", "Sign in to enter the Virtual Campus."],
    signup: ["Create your account", "Joined before? Use the same email and your progress will be kept."],
    verify: ["Check your email", "Enter the 8-digit code we sent you."],
    forgot: ["Forgot your password?", "Enter your email and we will send you a code."],
    reset: ["Choose a new password", "Enter the code from your email and a new password."],
  };
  const [title, lead] = titles[step];
  const needsEmail = step !== "verify" && step !== "reset";
  const needsPassword = step === "signin" || step === "signup" || step === "reset";
  const needsCode = step === "verify" || step === "reset";

  return (
    <div className="mx-auto flex min-h-svh max-w-md flex-col justify-center gap-6 p-6">
      <Brand />
      <div className="space-y-1">
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        <p className="text-sm text-muted-foreground">{lead}</p>
      </div>
      {notice && <p className="rounded-md bg-primary/10 p-3 text-sm">{notice}</p>}
      {options?.google && (step === "signin" || step === "signup") && (
        <div className="space-y-4">
          <Button
            type="button"
            variant="outline"
            className="w-full gap-2"
            disabled={busy}
            onClick={() => {
              setBusy(true);
              // Come back to this page so the account is set up before going on.
              void signIn("google", { redirectTo: `/signin?next=${encodeURIComponent(next)}` }).catch(() => {
                setBusy(false);
                setError("Google sign-in did not start. Please try again, or use your email.");
              });
            }}
          >
            <GoogleMark /> Continue with Google
          </Button>
          <div className="flex items-center gap-3 text-xs text-muted-foreground">
            <span className="h-px flex-1 bg-border" /> or use your email <span className="h-px flex-1 bg-border" />
          </div>
        </div>
      )}
      <form onSubmit={submit} className="space-y-4">
        {step === "signup" && (
          <div className="space-y-1.5">
            <Label htmlFor="name">Your name</Label>
            <Input id="name" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} />
          </div>
        )}
        {needsEmail && (
          <div className="space-y-1.5">
            <Label htmlFor="email">Email</Label>
            <Input id="email" type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
        )}
        {needsCode && (
          <div className="space-y-1.5">
            <Label htmlFor="code">8-digit code</Label>
            <Input id="code" inputMode="numeric" autoComplete="one-time-code" required pattern="[0-9]{8}" maxLength={8} value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} />
          </div>
        )}
        {needsPassword && (
          <div className="space-y-1.5">
            <Label htmlFor="password">{step === "reset" ? "New password" : "Password"}</Label>
            <Input
              id="password"
              type="password"
              autoComplete={step === "signin" ? "current-password" : "new-password"}
              required
              minLength={step === "signin" ? 1 : 8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
            {step !== "signin" && <p className="text-xs text-muted-foreground">At least 8 characters.</p>}
          </div>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy && <Loader2 className="size-4 animate-spin" />}
          {step === "signin" ? "Sign in" : step === "signup" ? "Create account" : step === "forgot" ? "Send code" : step === "reset" ? "Save new password" : "Confirm"}
        </Button>
      </form>
      <div className="flex flex-wrap justify-between gap-2 text-sm">
        {step === "signin" && (
          <>
            <button type="button" className="underline" onClick={() => go("signup")}>Create account</button>
            <button type="button" className="underline" onClick={() => go("forgot")}>Forgot password</button>
          </>
        )}
        {step !== "signin" && (
          <button type="button" className="underline" onClick={() => go("signin")}>Back to sign in</button>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        By continuing you agree to our <Link className="underline" to="/policies/terms">Terms</Link> and{" "}
        <Link className="underline" to="/policies/privacy">Privacy Policy</Link>.
      </p>
    </div>
  );
}
