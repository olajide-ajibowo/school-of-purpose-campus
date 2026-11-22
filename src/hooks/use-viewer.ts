import { useQuery } from "convex/react";
import { api } from "@/convex/_generated/api.js";

export function useViewer() {
  const viewer = useQuery(api.users.getCurrentUser, {});
  const role = viewer?.role ?? "student";
  return {
    viewer,
    isLoading: viewer === undefined,
    isAdmin: role === "admin" || role === "owner",
    isStaff: role === "admin" || role === "owner" || role === "lecturer",
  };
}
