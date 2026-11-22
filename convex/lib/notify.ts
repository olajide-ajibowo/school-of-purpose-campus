import type { MutationCtx, QueryCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";

export type NotifyCategory = "reviews" | "messages" | "classes";

// Every category is on unless the person switched it off.
export async function wantsCategory(ctx: QueryCtx, userId: Id<"users">, category: NotifyCategory): Promise<boolean> {
  const prefs = await ctx.db.query("notificationPrefs").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
  return prefs?.[category] !== false;
}

// Creates an in-app notification unless the person switched that category off.
export async function notify(
  ctx: MutationCtx,
  userId: Id<"users">,
  category: NotifyCategory,
  title: string,
  body: string,
  link: string,
  // When set, also emails the person: "You have a message from <fromName>".
  emailFrom?: string,
): Promise<void> {
  if (!(await wantsCategory(ctx, userId, category))) return;
  await ctx.db.insert("notifications", { userId, category, title, body, link, read: false });
  if (emailFrom) await ctx.scheduler.runAfter(0, internal.emails.send.messageAlert, { userId, fromName: emailFrom, preview: body.slice(0, 300), path: link });
}
