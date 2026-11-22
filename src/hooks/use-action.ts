import { useState } from "react";
import { ConvexError } from "convex/values";
import { toast } from "sonner";

export function errorMessage(error: unknown): string {
  if (error instanceof ConvexError) {
    const data = error.data as { message?: string };
    return data.message ?? "Something went wrong";
  }
  return "Something went wrong";
}

// Wraps an async action with a pending flag and toast errors.
export function useAction<Args extends unknown[]>(
  fn: (...args: Args) => Promise<unknown>,
  success?: string,
) {
  const [pending, setPending] = useState(false);
  const run = async (...args: Args) => {
    setPending(true);
    try {
      await fn(...args);
      if (success) toast.success(success);
      return true;
    } catch (error) {
      toast.error(errorMessage(error));
      return false;
    } finally {
      setPending(false);
    }
  };
  return { run, pending };
}
