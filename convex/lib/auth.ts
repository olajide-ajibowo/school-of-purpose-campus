import { ConvexError } from "convex/values";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc } from "../_generated/dataModel";

export async function getViewer(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users"> | null> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return null;
  // Tokens from our own sign-in carry "userId|sessionId" as the subject.
  const userId = ctx.db.normalizeId("users", identity.subject.split("|")[0] ?? "");
  if (userId) {
    const user = await ctx.db.get(userId);
    // An account waiting to be deleted is treated as signed out everywhere.
    return user?.deletionRequestedAt ? null : user;
  }
  // Otherwise match the stored sign-in id (older records and tests).
  return await ctx.db
    .query("users")
    .withIndex("by_token", (q) => q.eq("tokenIdentifier", identity.tokenIdentifier))
    .unique();
}

export async function requireViewer(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const user = await getViewer(ctx);
  if (!user) {
    throw new ConvexError({
      code: "UNAUTHENTICATED",
      message: "Please sign in",
    });
  }
  return user;
}

export function isAdminRole(role: Doc<"users">["role"]): boolean {
  return role === "admin" || role === "owner";
}

export function isStaffRole(role: Doc<"users">["role"]): boolean {
  return role === "lecturer" || isAdminRole(role);
}

export async function requireAdmin(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const user = await requireViewer(ctx);
  if (!isAdminRole(user.role)) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Admin access required",
    });
  }
  return user;
}

// Admins, owners and Chapel Leaders may manage Chapel posts.
export function canEditChapel(user: Doc<"users"> | null): boolean {
  return !!user && (isAdminRole(user.role) || user.chapelLeader === true);
}

export async function requireChapelEditor(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const user = await requireViewer(ctx);
  if (!canEditChapel(user)) {
    throw new ConvexError({ code: "FORBIDDEN", message: "Chapel Leader access required" });
  }
  return user;
}

export async function requireStaff(
  ctx: QueryCtx | MutationCtx,
): Promise<Doc<"users">> {
  const user = await requireViewer(ctx);
  if (!isStaffRole(user.role)) {
    throw new ConvexError({
      code: "FORBIDDEN",
      message: "Staff access required",
    });
  }
  return user;
}
