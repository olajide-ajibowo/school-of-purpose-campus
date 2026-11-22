import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { getViewer, requireStaff, requireViewer } from "../lib/auth.ts";
import { notify } from "../lib/notify.ts";
import { OUTCOME_TASKS, isCalendarDate } from "../lib/journey.ts";

const MAX_TEXT = 40_000;
const MAX_POST = 1000;

async function mineFor(ctx: QueryCtx, userId: Id<"users">, courseCode: string) {
  return await ctx.db
    .query("outcomeSubmissions")
    .withIndex("by_user_and_course", (q) => q.eq("userId", userId).eq("courseCode", courseCode))
    .unique();
}

function submissionTask(courseCode: string) {
  const task = OUTCOME_TASKS[courseCode];
  if (!task || task.kind !== "submission") throw new ConvexError({ code: "BAD_REQUEST", message: "This course has no written outcome task" });
  return task;
}

// Private tasks are visible to staff only once the student shares them.
const visibleToStaff = (s: Doc<"outcomeSubmissions">) => {
  const task = OUTCOME_TASKS[s.courseCode];
  return !(task?.kind === "submission" && task.privacy === "lecturer_optional") || s.sharedWithLecturer;
};

export const mine = query({
  args: { courseCode: v.string() },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const s = await mineFor(ctx, user._id, args.courseCode);
    if (!s) return null;
    return { ...s, fileUrl: s.fileId ? await ctx.storage.getUrl(s.fileId) : null };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireViewer(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const save = mutation({
  args: {
    courseCode: v.string(),
    text: v.string(),
    fileId: v.optional(v.union(v.id("_storage"), v.null())),
    fileName: v.optional(v.string()),
    sharedWithLecturer: v.optional(v.boolean()),
    signedName: v.optional(v.string()),
    signedDate: v.optional(v.string()),
    partnerName: v.optional(v.string()),
    submit: v.boolean(),
  },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const task = submissionTask(args.courseCode);
    const text = args.text.trim();
    if (text.length > MAX_TEXT) throw new ConvexError({ code: "BAD_REQUEST", message: "That is too long. Upload it as a file instead." });
    const existing = await mineFor(ctx, user._id, args.courseCode);
    const fileId = args.fileId === null ? undefined : (args.fileId ?? existing?.fileId);
    const fileName = args.fileId === null ? undefined : (args.fileName ?? existing?.fileName);
    if (args.submit) {
      if (!text && !fileId) throw new ConvexError({ code: "BAD_REQUEST", message: "Write your answer or attach a file first" });
      if (task.signed && (!args.signedName?.trim() || !args.signedDate || !isCalendarDate(args.signedDate))) {
        throw new ConvexError({ code: "BAD_REQUEST", message: "Sign with your full name and the date" });
      }
      if (task.partner && !args.partnerName?.trim()) throw new ConvexError({ code: "BAD_REQUEST", message: "Name your accountability partner" });
    }
    const now = new Date().toISOString();
    const fields = {
      text,
      fileId,
      fileName,
      // Only the lecturer-optional task can be kept private. Everything else is seen by the lecturer.
      sharedWithLecturer: task.privacy === "lecturer_optional" ? Boolean(args.sharedWithLecturer) : true,
      signedName: args.signedName?.trim() || undefined,
      signedDate: args.signedDate || undefined,
      partnerName: args.partnerName?.trim() || undefined,
      updatedAt: now,
      submittedAt: args.submit ? now : existing?.submittedAt,
    };
    if (existing) await ctx.db.patch("outcomeSubmissions", existing._id, fields);
    else await ctx.db.insert("outcomeSubmissions", { userId: user._id, courseCode: args.courseCode, ...fields });
    return null;
  },
});

// 3.5: the student may post their testimony to Campus Square.
export const shareToCommunity = mutation({
  args: { courseCode: v.string() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const task = submissionTask(args.courseCode);
    if (task.privacy !== "community_optional") throw new ConvexError({ code: "BAD_REQUEST", message: "This task cannot be shared" });
    const s = await mineFor(ctx, user._id, args.courseCode);
    if (!s?.text.trim()) throw new ConvexError({ code: "BAD_REQUEST", message: "Write your testimony first" });
    if (s.sharedPostId && (await ctx.db.get("squarePosts", s.sharedPostId))) {
      throw new ConvexError({ code: "CONFLICT", message: "Already shared with the community" });
    }
    if (s.text.length > MAX_POST) throw new ConvexError({ code: "BAD_REQUEST", message: `Campus Square posts are limited to ${MAX_POST} characters. Shorten it to share.` });
    const postId = await ctx.db.insert("squarePosts", { authorId: user._id, body: s.text.trim(), likeCount: 0, commentCount: 0, hidden: false });
    await ctx.db.patch("outcomeSubmissions", s._id, { sharedPostId: postId });
    return null;
  },
});

// ---- Lecturer review ----

async function withStudent(ctx: QueryCtx, s: Doc<"outcomeSubmissions">) {
  const student = await ctx.db.get("users", s.userId);
  return {
    ...s,
    studentName: student?.displayName ?? student?.name ?? student?.email ?? "Student",
    fileUrl: s.fileId ? await ctx.storage.getUrl(s.fileId) : null,
    title: OUTCOME_TASKS[s.courseCode]?.title ?? s.courseCode,
  };
}

export const staffList = query({
  args: { courseCode: v.string() },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const rows = await ctx.db.query("outcomeSubmissions").withIndex("by_course", (q) => q.eq("courseCode", args.courseCode)).order("desc").take(100);
    return await Promise.all(rows.filter((s) => s.submittedAt && visibleToStaff(s)).map((s) => withStudent(ctx, s)));
  },
});

export const giveFeedback = mutation({
  args: { submissionId: v.id("outcomeSubmissions"), feedback: v.string() },
  handler: async (ctx, args) => {
    const staff = await requireStaff(ctx);
    const s = await ctx.db.get("outcomeSubmissions", args.submissionId);
    if (!s || !visibleToStaff(s)) throw new ConvexError({ code: "NOT_FOUND", message: "Submission not found" });
    const feedback = args.feedback.trim();
    if (!feedback) throw new ConvexError({ code: "BAD_REQUEST", message: "Write some feedback first" });
    await ctx.db.patch("outcomeSubmissions", s._id, { feedback, reviewerName: staff.name ?? staff.email ?? "Lecturer" });
    await notifyStudent(ctx, s, feedback);
    return null;
  },
});

async function notifyStudent(ctx: MutationCtx, s: Doc<"outcomeSubmissions">, feedback: string) {
  const title = OUTCOME_TASKS[s.courseCode]?.title ?? "Outcome task";
  await notify(ctx, s.userId, "reviews", `Feedback on ${s.courseCode} ${title}`, feedback.slice(0, 200), "/learn");
}
