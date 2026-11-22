import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { notify } from "../lib/notify.ts";
import { requireStaff, requireViewer } from "../lib/auth.ts";

const MAX_SHARED = 20;

const status = v.union(v.literal("submitted"), v.literal("under_review"), v.literal("feedback_received"));

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    return await ctx.db.query("bowoReferrals").withIndex("by_student_and_createdAt", (q) => q.eq("studentId", me._id)).order("desc").take(30);
  },
});

// The student picks entries from their own profile. The text is copied at this moment,
// so later edits do not change what the lecturer already received.
export const submit = mutation({
  args: {
    question: v.string(),
    preferredStep: v.string(),
    itemIds: v.array(v.id("bowoProfileItems")),
    consent: v.boolean(),
  },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    if (!args.consent) throw new ConvexError({ code: "BAD_REQUEST", message: "Please confirm that you agree to share this summary." });
    const question = args.question.trim();
    if (question.length < 5 || question.length > 1000) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Please describe what you would like to discuss (5 to 1000 characters)." });
    }
    if (args.itemIds.length > MAX_SHARED) throw new ConvexError({ code: "BAD_REQUEST", message: `You can share up to ${MAX_SHARED} entries.` });
    const open = await ctx.db.query("bowoReferrals").withIndex("by_student_and_createdAt", (q) => q.eq("studentId", me._id)).order("desc").take(5);
    if (open.filter((r) => r.status !== "feedback_received").length >= 3) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "You already have several requests waiting. Please wait for feedback first." });
    }
    const shared: { section: string; text: string; origin: "user" | "ai" }[] = [];
    for (const id of new Set(args.itemIds)) {
      const item = await ctx.db.get("bowoProfileItems", id);
      if (!item || item.userId !== me._id) throw new ConvexError({ code: "FORBIDDEN", message: "You can only share your own entries." });
      shared.push({ section: item.section, text: item.text, origin: item.origin });
    }
    await ctx.db.insert("bowoReferrals", {
      studentId: me._id,
      studentName: me.displayName || me.name || "Student",
      question,
      preferredStep: args.preferredStep.trim().slice(0, 300),
      shared,
      status: "submitted",
      createdAt: new Date().toISOString(),
    });
    return null;
  },
});

export const withdraw = mutation({
  args: { referralId: v.id("bowoReferrals") },
  handler: async (ctx, args) => {
    const me = await requireViewer(ctx);
    const r = await ctx.db.get("bowoReferrals", args.referralId);
    if (!r || r.studentId !== me._id) throw new ConvexError({ code: "NOT_FOUND", message: "Request not found" });
    await ctx.db.delete("bowoReferrals", r._id);
    return null;
  },
});

// ---- Lecturer side ----

export const inbox = query({
  args: { status: v.optional(status) },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const wanted = args.status;
    if (wanted) {
      return await ctx.db.query("bowoReferrals").withIndex("by_status_and_createdAt", (q) => q.eq("status", wanted)).order("desc").take(50);
    }
    return await ctx.db.query("bowoReferrals").order("desc").take(50);
  },
});

// Only happens when a lecturer actually opens the request, so "under review" is never claimed early.
export const startReview = mutation({
  args: { referralId: v.id("bowoReferrals") },
  handler: async (ctx, args) => {
    const me = await requireStaff(ctx);
    const r = await ctx.db.get("bowoReferrals", args.referralId);
    if (!r || r.status !== "submitted") return null;
    await ctx.db.patch("bowoReferrals", r._id, { status: "under_review", lecturerId: me._id, lecturerName: me.displayName || me.name || "Lecturer" });
    return null;
  },
});

export const respond = mutation({
  args: { referralId: v.id("bowoReferrals"), feedback: v.string(), recommendation: v.string() },
  handler: async (ctx, args) => {
    const me = await requireStaff(ctx);
    const r = await ctx.db.get("bowoReferrals", args.referralId);
    if (!r) throw new ConvexError({ code: "NOT_FOUND", message: "Request not found" });
    const feedback = args.feedback.trim();
    if (feedback.length < 5 || feedback.length > 3000) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "Please write your feedback (5 to 3000 characters)." });
    }
    await ctx.db.patch("bowoReferrals", r._id, {
      status: "feedback_received",
      feedback,
      recommendation: args.recommendation.trim().slice(0, 500) || undefined,
      lecturerId: me._id,
      lecturerName: me.displayName || me.name || "Lecturer",
      reviewedAt: new Date().toISOString(),
    });
    await notify(ctx, r.studentId, "reviews", "Feedback on your BOWO AI request", "A lecturer has replied to what you shared.", "/bowo/profile");
    return null;
  },
});
