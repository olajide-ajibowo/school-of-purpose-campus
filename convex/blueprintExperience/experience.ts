import { ConvexError, v } from "convex/values";
import { internalMutation, internalQuery, mutation, query } from "../_generated/server";
import { internal } from "../_generated/api";
import { requireViewer, getViewer } from "../lib/auth.ts";
import { MAX_ANSWER_LENGTH, MIN_ANSWERS_FOR_AVATAR, QUESTION_IDS } from "./questions.ts";

const MAX_AVATARS = 5;
// A stuck generation (for example a failed deploy) can be retried after this long.
const STALE_MS = 5 * 60 * 1000;

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const me = await getViewer(ctx);
    if (!me) return null;
    const row = await ctx.db.query("blueprintExperiences").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    if (!row) return null;
    const avatarUrl = row.avatarStorageId ? await ctx.storage.getUrl(row.avatarStorageId) : null;
    return {
      answers: row.answers,
      avatarStatus: row.avatarStatus,
      avatarUrl,
      avatarError: row.avatarError ?? null,
      avatarsLeft: Math.max(0, MAX_AVATARS - row.avatarCount),
      updatedAt: row.updatedAt,
      story: row.story ?? null,
    };
  },
});

export const saveAnswers = mutation({
  args: { answers: v.record(v.string(), v.string()) },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const clean: Record<string, string> = {};
    for (const [id, text] of Object.entries(args.answers)) {
      if (!QUESTION_IDS.has(id)) throw new ConvexError({ code: "BAD_REQUEST", message: "Unknown question" });
      const t = text.trim();
      if (t.length > MAX_ANSWER_LENGTH) throw new ConvexError({ code: "BAD_REQUEST", message: "One answer is too long" });
      if (t) clean[id] = t;
    }
    const now = new Date().toISOString();
    const row = await ctx.db.query("blueprintExperiences").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    if (!row) {
      await ctx.db.insert("blueprintExperiences", { userId: me._id, answers: clean, avatarStatus: "none", avatarCount: 0, updatedAt: now });
    } else {
      await ctx.db.patch("blueprintExperiences", row._id, { answers: clean, updatedAt: now });
    }
    return null;
  },
});

export const saveStory = mutation({
  args: { path: v.string(), connected: v.number(), aligned: v.number(), total: v.number(), future: v.string() },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const row = await ctx.db.query("blueprintExperiences").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    if (!row) throw new ConvexError({ code: "NOT_FOUND", message: "Answer the questions first" });
    await ctx.db.patch("blueprintExperiences", row._id, {
      story: { path: args.path.slice(0, 40), connected: args.connected, aligned: args.aligned, total: args.total, future: args.future.slice(0, 200), completedAt: new Date().toISOString() },
    });
    return null;
  },
});

// Lets a student delete everything they saved here, including the generated picture.
export const removeMine = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const row = await ctx.db.query("blueprintExperiences").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    if (!row) return null;
    if (row.avatarStorageId) await ctx.storage.delete(row.avatarStorageId);
    await ctx.db.delete("blueprintExperiences", row._id);
    return null;
  },
});

export const startAvatar = mutation({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const row = await ctx.db.query("blueprintExperiences").withIndex("by_user", (q) => q.eq("userId", me._id)).unique();
    if (!row || Object.keys(row.answers).length < MIN_ANSWERS_FOR_AVATAR) {
      throw new ConvexError({ code: "BAD_REQUEST", message: `Answer at least ${MIN_ANSWERS_FOR_AVATAR} questions first` });
    }
    const since = row.generatingSince ? Date.parse(row.generatingSince) : 0;
    if (row.avatarStatus === "generating" && Date.now() - since < STALE_MS) {
      throw new ConvexError({ code: "CONFLICT", message: "Your visual is already being created" });
    }
    if (row.avatarCount >= MAX_AVATARS) {
      throw new ConvexError({ code: "FORBIDDEN", message: `You have used all ${MAX_AVATARS} visuals for now` });
    }
    const now = new Date().toISOString();
    await ctx.db.patch("blueprintExperiences", row._id, {
      avatarStatus: "generating",
      avatarError: undefined,
      generatingSince: now,
      avatarCount: row.avatarCount + 1,
    });
    await ctx.scheduler.runAfter(0, internal.blueprintExperience.avatarAction.run, { experienceId: row._id });
    return null;
  },
});

export const getForRun = internalQuery({
  args: { experienceId: v.id("blueprintExperiences") },
  handler: async (ctx, args) => {
    const row = await ctx.db.get("blueprintExperiences", args.experienceId);
    return row ? { answers: row.answers } : null;
  },
});

export const finishAvatar = internalMutation({
  args: { experienceId: v.id("blueprintExperiences"), storageId: v.id("_storage") },
  handler: async (ctx, args) => {
    const row = await ctx.db.get("blueprintExperiences", args.experienceId);
    if (!row) {
      await ctx.storage.delete(args.storageId);
      return null;
    }
    if (row.avatarStorageId) await ctx.storage.delete(row.avatarStorageId);
    await ctx.db.patch("blueprintExperiences", row._id, {
      avatarStatus: "ready",
      avatarStorageId: args.storageId,
      avatarError: undefined,
      generatingSince: undefined,
      updatedAt: new Date().toISOString(),
    });
    return null;
  },
});

export const failAvatar = internalMutation({
  args: { experienceId: v.id("blueprintExperiences"), message: v.string() },
  handler: async (ctx, args) => {
    const row = await ctx.db.get("blueprintExperiences", args.experienceId);
    if (!row) return null;
    // A failed try should not use up the student's allowance.
    await ctx.db.patch("blueprintExperiences", row._id, {
      avatarStatus: row.avatarStorageId ? "ready" : "failed",
      avatarError: args.message,
      generatingSince: undefined,
      avatarCount: Math.max(0, row.avatarCount - 1),
    });
    return null;
  },
});
