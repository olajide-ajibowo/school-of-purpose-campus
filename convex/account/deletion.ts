// Students can delete their own account. It is closed straight away and erased 14 days later,
// so a change of mind can still be undone by writing to the school. Payment records are kept
// (the law requires financial records); an issued certificate is kept unless the student asks otherwise.
import { ConvexError, v } from "convex/values";
import { internalMutation, mutation, query } from "../_generated/server";
import type { MutationCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import type { Id, TableNames } from "../_generated/dataModel";
import { isStaffRole } from "../lib/auth.ts";

export const GRACE_DAYS = 14;

function viewerId(ctx: { db: MutationCtx["db"] }, subject: string): Id<"users"> | null {
  return ctx.db.normalizeId("users", subject.split("|")[0] ?? "");
}

// For the "your account is being deleted" screen. Reads the account directly, because the
// usual sign-in check already treats it as signed out.
export const status = query({
  args: {},
  handler: async (ctx) => {
    const identity = await ctx.auth.getUserIdentity();
    if (!identity) return null;
    const id = ctx.db.normalizeId("users", identity.subject.split("|")[0] ?? "");
    const user = id ? await ctx.db.get(id) : null;
    if (!user?.deletionRequestedAt) return null;
    const eraseOn = new Date(Date.parse(user.deletionRequestedAt) + GRACE_DAYS * 86400000).toISOString();
    return { requestedAt: user.deletionRequestedAt, eraseOn };
  },
});

export const request = mutation({
  args: { confirm: v.string(), removeCertificate: v.boolean() },
  handler: async (ctx, args) => {
    const identity = await ctx.auth.getUserIdentity();
    const id = identity ? viewerId(ctx, identity.subject) : null;
    const user = id ? await ctx.db.get(id) : null;
    if (!user) throw new ConvexError({ code: "UNAUTHENTICATED", message: "Please sign in" });
    if (args.confirm.trim().toUpperCase() !== "DELETE") throw new ConvexError({ code: "BAD_REQUEST", message: "Type DELETE to confirm." });
    if (isStaffRole(user.role)) throw new ConvexError({ code: "FORBIDDEN", message: "Staff accounts are closed by an administrator. Please contact the school." });
    if (user.deletionRequestedAt) return null;
    await ctx.db.patch("users", user._id, { deletionRequestedAt: new Date().toISOString(), deletionRemoveCertificate: args.removeCertificate });
    // Sign out on every device.
    const sessions = await ctx.db.query("authSessions").withIndex("userId", (q) => q.eq("userId", user._id)).take(200);
    for (const s of sessions) {
      const tokens = await ctx.db.query("authRefreshTokens").withIndex("sessionId", (q) => q.eq("sessionId", s._id)).take(200);
      for (const t of tokens) await ctx.db.delete("authRefreshTokens", t._id);
      await ctx.db.delete("authSessions", s._id);
    }
    // Let the administrators know.
    const staff = (await ctx.db.query("users").take(5000)).filter((u) => u.role === "admin" || u.role === "owner");
    for (const a of staff) {
      await ctx.db.insert("notifications", {
        userId: a._id, category: "messages", read: false, link: "/admin",
        title: "A student asked to delete their account",
        body: `${user.name ?? user.email ?? "A student"} (${user.email ?? "no email"}) closed their account. It will be erased in ${GRACE_DAYS} days unless restored.`,
      });
    }
    return null;
  },
});

// Staff restore (run from the backend jobs workflow): undo a deletion request within the 14 days.
export const restore = internalMutation({
  args: { email: v.string() },
  handler: async (ctx, args): Promise<string> => {
    const user = await ctx.db.query("users").withIndex("email", (q) => q.eq("email", args.email.trim().toLowerCase())).first()
      ?? await ctx.db.query("users").withIndex("email", (q) => q.eq("email", args.email.trim())).first();
    if (!user?.deletionRequestedAt) return "No pending deletion for that email";
    await ctx.db.patch("users", user._id, { deletionRequestedAt: undefined, deletionRemoveCertificate: undefined });
    return `Restored ${args.email}`;
  },
});

// Every table holding a student's own data, and the field that points to them.
// Not here on purpose: payments and subscriptions (kept by law), certificates (handled below),
// and records where the person is only the staff member involved (markedBy, reviewerId and so on).
const PERSONAL: [TableNames, string][] = [
  ["enrolments", "userId"], ["accessGrants", "userId"], ["admissionApplications", "userId"], ["admissionLetters", "userId"],
  ["interviewBookings", "userId"], ["attendance", "userId"], ["examAllowances", "userId"], ["classReps", "userId"],
  ["classQuestions", "userId"], ["submissions", "userId"], ["lessonProgress", "userId"], ["blueprints", "userId"],
  ["outcomeSubmissions", "userId"], ["routinePlans", "userId"], ["routineCheckins", "userId"], ["capstones", "userId"],
  ["devotionNotes", "userId"], ["canteenVotes", "userId"], ["accommodationListings", "ownerId"], ["devotionReads", "userId"],
  ["hostelMembers", "userId"], ["hostelPosts", "userId"], ["canteenSeats", "userId"], ["resourceBookmarks", "userId"],
  ["resourceProgress", "userId"], ["squareComments", "authorId"], ["squarePosts", "authorId"], ["tribeMembers", "userId"],
  ["tribePosts", "authorId"], ["tribeChallengeDone", "userId"], ["circleCheckins", "userId"], ["tribePrefs", "userId"],
  ["squareReactions", "userId"], ["squareReports", "reporterId"], ["squareBlocks", "blockerId"], ["squareBlocks", "blockedId"],
  ["squareMessages", "fromId"], ["squareMessages", "toId"], ["conversations", "studentId"], ["chatMessages", "senderId"],
  ["notifications", "userId"], ["notificationPrefs", "userId"], ["pushIdentities", "userId"], ["pushReminders", "userId"],
  ["examAttempts", "userId"], ["blueprintExperiences", "userId"], ["gameScores", "userId"], ["bowoConversations", "userId"],
  ["bowoUsage", "userId"], ["bowoUploads", "userId"], ["bowoProfileItems", "userId"], ["bowoJourney", "userId"],
  ["bowoReferrals", "studentId"], ["authAccounts", "userId"], ["authSessions", "userId"],
];
const PAGE = 300;

async function removeRow(ctx: MutationCtx, table: TableNames, row: Record<string, unknown> & { _id: string }) {
  const id = row._id as never;
  // Children that only make sense with their parent.
  if (table === "bowoConversations") {
    for (const m of await ctx.db.query("bowoMessages").withIndex("by_conversation", (q) => q.eq("conversationId", id)).take(2000)) {
      for (const a of m.attachments ?? []) await ctx.storage.delete(a.storageId).catch(() => {});
      await ctx.db.delete("bowoMessages", m._id);
    }
  }
  if (table === "conversations") {
    for (const m of await ctx.db.query("chatMessages").withIndex("by_conversation", (q) => q.eq("conversationId", id)).take(2000)) await ctx.db.delete("chatMessages", m._id);
  }
  if (table === "squarePosts") {
    for (const c of await ctx.db.query("squareComments").withIndex("by_post", (q) => q.eq("postId", id)).take(2000)) await ctx.db.delete("squareComments", c._id);
  }
  if (table === "authSessions") {
    for (const t of await ctx.db.query("authRefreshTokens").withIndex("sessionId", (q) => q.eq("sessionId", id)).take(500)) await ctx.db.delete("authRefreshTokens", t._id);
  }
  if (typeof row.storageId === "string") await ctx.storage.delete(row.storageId as Id<"_storage">).catch(() => {});
  await ctx.db.delete(table, id);
}

// Erases one page of one table, then schedules the next. Only rows pointing at this user are touched.
export const eraseStep = internalMutation({
  args: { userId: v.id("users"), step: v.number(), cursor: v.union(v.string(), v.null()) },
  handler: async (ctx, { userId, step, cursor }) => {
    const user = await ctx.db.get(userId);
    if (!user?.deletionRequestedAt) return null; // restored in the meantime
    if (step < PERSONAL.length) {
      const [table, field] = PERSONAL[step];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const page = await (ctx.db.query(table) as any).paginate({ cursor, numItems: PAGE });
      for (const row of page.page) if (row[field] === userId) await removeRow(ctx, table, row);
      await ctx.scheduler.runAfter(0, internal.account.deletion.eraseStep,
        page.isDone ? { userId, step: step + 1, cursor: null } : { userId, step, cursor: page.continueCursor });
      return null;
    }
    // Last step: certificates (if asked), the photo, then the account itself.
    if (user.deletionRemoveCertificate) {
      for (const c of await ctx.db.query("certificates").withIndex("by_user", (q) => q.eq("userId", userId)).take(100)) await ctx.db.delete("certificates", c._id);
    }
    if (user.avatarStorageId) await ctx.storage.delete(user.avatarStorageId).catch(() => {});
    await ctx.db.delete("users", userId);
    return null;
  },
});

// Daily: start erasing accounts whose 14 days have passed.
export const eraseDue = internalMutation({
  args: {},
  handler: async (ctx) => {
    const cutoff = Date.now() - GRACE_DAYS * 86400000;
    const due = (await ctx.db.query("users").take(10000)).filter((u) => u.deletionRequestedAt && Date.parse(u.deletionRequestedAt) <= cutoff);
    for (const u of due) await ctx.scheduler.runAfter(0, internal.account.deletion.eraseStep, { userId: u._id, step: 0, cursor: null });
    return due.length;
  },
});
