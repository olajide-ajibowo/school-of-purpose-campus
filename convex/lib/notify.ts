import type { MutationCtx, QueryCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";

export type NotifyCategory = "reviews" | "messages" | "classes";

type Prefs = { reviews: boolean; messages: boolean; classes: boolean; email: boolean };

async function prefsOf(ctx: QueryCtx, userId: Id<"users">): Promise<Prefs> {
  const p = await ctx.db.query("notificationPrefs").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
  return { reviews: p?.reviews !== false, messages: p?.messages !== false, classes: p?.classes !== false, email: p?.email !== false };
}

// Every category is on unless the person switched it off.
export async function wantsCategory(ctx: QueryCtx, userId: Id<"users">, category: NotifyCategory): Promise<boolean> {
  return (await prefsOf(ctx, userId))[category];
}

export type NotifyOptions = {
  // "always": decisions the person must not miss (admission, withdrawal). They are sent even if
  // the category or email copies are switched off. "none": the caller sends its own email (letters).
  email?: "auto" | "always" | "none";
  // Send to this address instead of the account email, e.g. the email on an admission form.
  to?: string;
};

// Creates an in-app notification and, unless switched off, emails a copy, because not everyone
// opens the campus every day.
export async function notify(
  ctx: MutationCtx,
  userId: Id<"users">,
  category: NotifyCategory,
  title: string,
  body: string,
  link: string,
  // When set, the email reads "You have a message from <fromName>".
  emailFrom?: string,
  options: NotifyOptions = {},
): Promise<void> {
  const prefs = await prefsOf(ctx, userId);
  const mode = options.email ?? "auto";
  if (!prefs[category] && mode !== "always") return;
  await ctx.db.insert("notifications", { userId, category, title, body, link, read: false });
  if (mode === "none" || (mode === "auto" && !prefs.email)) return;
  if (emailFrom) {
    await ctx.scheduler.runAfter(0, internal.emails.send.messageAlert, { userId, fromName: emailFrom, preview: body.slice(0, 300), path: link });
  } else {
    await ctx.scheduler.runAfter(0, internal.emails.send.notice, { userId, title, body: body.slice(0, 2000), path: link, ...(options.to ? { to: options.to } : {}) });
  }
}
