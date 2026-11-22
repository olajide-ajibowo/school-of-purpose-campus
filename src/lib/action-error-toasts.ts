import { toast } from "sonner";
import { errorMessage } from "@/hooks/use-action.ts";

// Many buttons fire a backend action without their own error handling. If one fails, show the
// reason instead of leaving the button looking dead. Only Convex errors are surfaced; other
// rejections (aborted media, extensions) stay silent.
export function installActionErrorToasts() {
  window.addEventListener("unhandledrejection", (event) => {
    const reason: unknown = event.reason;
    const isConvex =
      reason instanceof Error &&
      (reason.name === "ConvexError" || /\[CONVEX [QMA]\(/.test(reason.message));
    if (!isConvex) return;
    event.preventDefault();
    const message = errorMessage(reason);
    toast.error(message === "Something went wrong" ? "That did not go through. Please try again." : message);
  });
}
