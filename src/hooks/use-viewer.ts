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
    // Admins, owners and Chapel Leaders may post, edit and remove Chapel posts.
    canEditChapel: role === "admin" || role === "owner" || viewer?.chapelLeader === true,
  };
}
