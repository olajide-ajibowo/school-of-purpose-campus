import { ConvexError, v } from "convex/values";
import { internalQuery, mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { getViewer, isStaffRole, requireStaff, requireViewer } from "../lib/auth.ts";
import { classWindow, roomNameFor } from "../lib/classWindow.ts";
import { placeOpens } from "../lib/access.ts";

const MAX_QUESTION = 500;

type Access = { user: Doc<"users">; session: Doc<"sessions">; isStaff: boolean };

// Staff can enter any class; students only classes of a cohort they are actively enrolled in.
async function canEnter(ctx: QueryCtx | MutationCtx, user: Doc<"users">, session: Doc<"sessions">) {
  if (isStaffRole(user.role)) return true;
  const enrolment = await ctx.db
    .query("enrolments")
    .withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id).eq("cohortId", session.cohortId))
    .unique();
  return enrolment?.status === "active" && (await placeOpens(ctx, enrolment));
}

async function requireAccess(ctx: QueryCtx | MutationCtx, sessionId: Id<"sessions">): Promise<Access> {
  const user = await requireViewer(ctx);
  const session = await ctx.db.get("sessions", sessionId);
  if (!session || !(await canEnter(ctx, user, session))) {
    throw new ConvexError({ code: "FORBIDDEN", message: "This class is not available to you." });
  }
  return { user, session, isStaff: isStaffRole(user.role) };
}

// Used by the token action, which runs with the caller's identity.
export const staffCheck = internalQuery({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return null;
  },
});

export const accessForToken = internalQuery({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, args) => {
    const { user, session, isStaff } = await requireAccess(ctx, args.sessionId);
    const window = classWindow(session.startsAt, session.durationMin, Date.now());
    return {
      userId: user._id,
      name: user.name ?? user.email ?? "Student",
      isStaff,
      window,
      roomName: roomNameFor(session._id),
      title: session.title,
    };
  },
});

export const askQuestion = mutation({
  args: { sessionId: v.id("sessions"), text: v.string() },
  handler: async (ctx, args) => {
    const { user } = await requireAccess(ctx, args.sessionId);
    const text = args.text.trim();
    if (!text) throw new ConvexError({ code: "BAD_REQUEST", message: "Please type your question." });
    if (text.length > MAX_QUESTION) throw new ConvexError({ code: "BAD_REQUEST", message: `Questions can be up to ${MAX_QUESTION} characters.` });
    await ctx.db.insert("classQuestions", { sessionId: args.sessionId, userId: user._id, text, answered: false });
    return null;
  },
});

export const questions = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const session = await ctx.db.get("sessions", args.sessionId);
    if (!session || !(await canEnter(ctx, user, session))) return [];
    const rows = await ctx.db
      .query("classQuestions")
      .withIndex("by_session", (q) => q.eq("sessionId", args.sessionId))
      .order("desc")
      .take(100);
    const names = new Map<Id<"users">, string>();
    for (const r of rows) {
      if (names.has(r.userId)) continue;
      const u = await ctx.db.get("users", r.userId);
      names.set(r.userId, u?.name ?? "Student");
    }
    return rows.reverse().map((r) => ({
      _id: r._id,
      _creationTime: r._creationTime,
      text: r.text,
      answered: r.answered,
      author: names.get(r.userId) ?? "Student",
      mine: r.userId === user._id,
    }));
  },
});

export const setAnswered = mutation({
  args: { questionId: v.id("classQuestions"), answered: v.boolean() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const q = await ctx.db.get("classQuestions", args.questionId);
    if (!q) throw new ConvexError({ code: "NOT_FOUND", message: "Question not found" });
    await ctx.db.patch("classQuestions", q._id, { answered: args.answered });
    return null;
  },
});

export const generateRecordingUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireStaff(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const saveRecording = mutation({
  args: { sessionId: v.id("sessions"), storageId: v.id("_storage"), durationSec: v.number() },
  handler: async (ctx, args) => {
    const staff = await requireStaff(ctx);
    const session = await ctx.db.get("sessions", args.sessionId);
    const file = await ctx.db.system.get("_storage", args.storageId);
    if (!session || !file) throw new ConvexError({ code: "NOT_FOUND", message: "The recording could not be saved." });
    const type = (file.contentType ?? "").split(";")[0];
    if (type !== "video/webm" && type !== "video/mp4") {
      await ctx.storage.delete(args.storageId);
      throw new ConvexError({ code: "BAD_REQUEST", message: "Recordings must be video files." });
    }
    await ctx.db.insert("classRecordings", {
      sessionId: args.sessionId,
      storageId: args.storageId,
      recordedBy: staff._id,
      durationSec: Math.max(0, Math.round(args.durationSec)),
      size: file.size,
      recordedAt: new Date().toISOString(),
    });
    return null;
  },
});

export const recordings = query({
  args: { sessionId: v.id("sessions") },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const session = await ctx.db.get("sessions", args.sessionId);
    if (!session || !(await canEnter(ctx, user, session))) return [];
    const rows = await ctx.db
      .query("classRecordings")
      .withIndex("by_session", (q) => q.eq("sessionId", args.sessionId))
      .take(20);
    return await Promise.all(rows.map(async (r) => ({ ...r, url: await ctx.storage.getUrl(r.storageId) })));
  },
});

export const deleteRecording = mutation({
  args: { recordingId: v.id("classRecordings") },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const r = await ctx.db.get("classRecordings", args.recordingId);
    if (!r) return null;
    await ctx.storage.delete(r.storageId);
    await ctx.db.delete("classRecordings", r._id);
    return null;
  },
});

// Removes everything that belongs to a class. Bounded: a class has at most a few hundred rows.
export async function deleteClassData(ctx: MutationCtx, sessionId: Id<"sessions">) {
  const qs = await ctx.db.query("classQuestions").withIndex("by_session", (q) => q.eq("sessionId", sessionId)).take(500);
  for (const q of qs) await ctx.db.delete("classQuestions", q._id);
  const recs = await ctx.db.query("classRecordings").withIndex("by_session", (q) => q.eq("sessionId", sessionId)).take(50);
  for (const r of recs) {
    await ctx.storage.delete(r.storageId);
    await ctx.db.delete("classRecordings", r._id);
  }
}
