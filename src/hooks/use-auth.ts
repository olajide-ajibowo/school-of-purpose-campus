import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { useConvexAuth } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";

export type SignInMode = "signin" | "signup";

// The address to come back to after signing in.
export const signInPath = (mode: SignInMode = "signin", next?: string) => {
  const back = next ?? (typeof window !== "undefined" ? window.location.pathname + window.location.search : "/");
  const safe = back.startsWith("/") && !back.startsWith("//") && !back.startsWith("/signin") ? back : "/dashboard";
  return `/signin?mode=${mode}&next=${encodeURIComponent(safe)}`;
};

export function useAuth() {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signOut } = useAuthActions();
  const navigate = useNavigate();
  const signin = useCallback(async (mode: SignInMode = "signin") => navigate(signInPath(mode)), [navigate]);
  const signout = useCallback(async () => {
    await signOut();
    navigate("/", { replace: true });
  }, [signOut, navigate]);
  return { isAuthenticated, isLoading, signin, signout, error: undefined as Error | undefined };
}
