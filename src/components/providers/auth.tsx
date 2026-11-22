// Sign-in state now lives in ConvexAuthProvider (see convex.tsx). Kept so existing imports still work.
export function AuthProvider({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
