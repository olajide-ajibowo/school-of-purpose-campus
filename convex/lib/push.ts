import type { MutationCtx, QueryCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import type { Id } from "../_generated/dataModel";

export type PushKind = "pushClasses" | "pushAnnouncements" | "pushStreak";

// A nudge goes out if a student who was learning has done nothing for this long.
export const NUDGE_AFTER_MS = 20 * 3600 * 1000;
export const CLASS_LEAD_MS = 30 * 60 * 1000;
const MAX_DEVICES = 2000;

async function wants(ctx: QueryCtx, userId: Id<"users">, kind: PushKind): Promise<boolean> {
  const p = await ctx.db.query("notificationPrefs").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
  return p?.[kind] ?? true;
}

// Push targets for the given people (or every subscribed device), honouring each person's choices.
export async function audience(ctx: QueryCtx, kind: PushKind, userIds?: Id<"users">[]): Promise<string[]> {
  const devices = userIds
    ? (await Promise.all(userIds.map((id) => ctx.db.query("pushIdentities").withIndex("by_user", (q) => q.eq("userId", id)).take(10)))).flat()
    : await ctx.db.query("pushIdentities").take(MAX_DEVICES);
  const allowed = new Map<Id<"users">, boolean>();
  const targets = new Set<string>();
  for (const d of devices) {
    if (!allowed.has(d.userId)) allowed.set(d.userId, await wants(ctx, d.userId, kind));
    if (allowed.get(d.userId)) targets.add(d.visitorId);
  }
  return [...targets];
}

export async function sendPush(ctx: MutationCtx, visitorIds: string[], title: string, body: string, url: string): Promise<void> {
  if (visitorIds.length === 0) return;
  await ctx.scheduler.runAfter(0, internal.push.actions.send, { visitorIds, title, body, url });
}

// Called after any real learning action. Only students with push on get a nudge scheduled,
// and each new action replaces the pending one, so there is at most one per student.
export async function recordActivity(ctx: MutationCtx, userId: Id<"users">): Promise<void> {
  const device = await ctx.db.query("pushIdentities").withIndex("by_user", (q) => q.eq("userId", userId)).first();
  if (!device) return;
  const existing = await ctx.db.query("pushReminders").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
  if (existing) await ctx.scheduler.cancel(existing.nudgeJobId);
  const nudgeJobId = await ctx.scheduler.runAfter(NUDGE_AFTER_MS, internal.push.reminders.streakNudge, { userId });
  if (existing) await ctx.db.patch("pushReminders", existing._id, { nudgeJobId });
  else await ctx.db.insert("pushReminders", { userId, nudgeJobId });
}

// Schedules the "class starts soon" reminder. The reminder re-checks the class when it fires.
export async function scheduleClassReminder(ctx: MutationCtx, sessionId: Id<"sessions">, startsAt: string): Promise<void> {
  const start = Date.parse(startsAt);
  if (!Number.isFinite(start) || start <= Date.now()) return;
  const at = Math.max(Date.now(), start - CLASS_LEAD_MS);
  await ctx.scheduler.runAt(at, internal.push.reminders.classReminder, { sessionId, startsAt });
}
