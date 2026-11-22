import { v } from "convex/values";
import { internalQuery } from "../_generated/server";

// Only the address and name are needed to send an alert.
export const recipient = internalQuery({
  args: { userId: v.id("users") },
  handler: async (ctx, args) => {
    const u = await ctx.db.get("users", args.userId);
    if (!u?.email) return null;
    return { email: u.email, name: u.displayName ?? u.name ?? "" };
  },
});

export const recipients = internalQuery({
  args: { userIds: v.array(v.id("users")) },
  handler: async (ctx, args) => {
    const users = await Promise.all(args.userIds.map((id) => ctx.db.get("users", id)));
    return users.flatMap((u) => (u?.email ? [{ email: u.email, name: u.displayName ?? u.name ?? "" }] : []));
  },
});
