import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { getViewer, requireStaff, requireViewer } from "../lib/auth.ts";
import { notify } from "../lib/notify.ts";
import { PROOFS, TRACKER } from "../lib/journey.ts";
import { capstoneStatusValidator } from "../schema.ts";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = () => "SOP-C" + Array.from({ length: 7 }, () => CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)]).join("");

async function mineOrNull(ctx: QueryCtx, userId: Id<"users">) {
  return await ctx.db.query("capstones").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
}

async function launchPlanOf(ctx: QueryCtx, userId: Id<"users">) {
  return await ctx.db
    .query("outcomeSubmissions")
    .withIndex("by_user_and_course", (q) => q.eq("userId", userId).eq("courseCode", "4.3"))
    .unique();
}

async function blueprintOf(ctx: QueryCtx, userId: Id<"users">) {
  return await ctx.db.query("blueprints").withIndex("by_user", (q) => q.eq("userId", userId)).unique();
}

// What is still missing before the portfolio can be submitted.
async function checklist(ctx: QueryCtx, userId: Id<"users">, c: Doc<"capstones"> | null) {
  const [b, plan] = await Promise.all([blueprintOf(ctx, userId), launchPlanOf(ctx, userId)]);
  const filled = TRACKER.filter((t) => b?.items[t.key]?.trim()).length;
  return {
    itemsFilled: filled,
    itemsTotal: TRACKER.length,
    hasCleanSheet: Boolean(c?.cleanSheetId),
    hasLaunchPlan: Boolean(plan?.submittedAt),
    items: b?.items ?? {},
    launchPlan: plan ? [plan.text, plan.fileName ? `Attached: ${plan.fileName}` : ""].filter(Boolean).join("\n\n") : "",
    launchPlanFileId: plan?.fileId,
  };
}

async function shape(ctx: QueryCtx, c: Doc<"capstones">) {
  return {
    ...c,
    cleanSheetUrl: c.cleanSheetId ? await ctx.storage.getUrl(c.cleanSheetId) : null,
  };
}

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const c = await mineOrNull(ctx, user._id);
    const list = await checklist(ctx, user._id, c);
    return {
      capstone: c ? await shape(ctx, c) : null,
      checklist: { itemsFilled: list.itemsFilled, itemsTotal: list.itemsTotal, hasCleanSheet: list.hasCleanSheet, hasLaunchPlan: list.hasLaunchPlan },
    };
  },
});

export const generateUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireViewer(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

const editable = (c: Doc<"capstones"> | null) => !c || c.status === "draft" || c.status === "changes_requested";

export const saveCleanSheet = mutation({
  args: { storageId: v.id("_storage"), fileName: v.string() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const c = await mineOrNull(ctx, user._id);
    if (!editable(c)) throw new ConvexError({ code: "FORBIDDEN", message: "Your portfolio is with your lecturer" });
    if (c) await ctx.db.patch("capstones", c._id, { cleanSheetId: args.storageId, cleanSheetName: args.fileName });
    else await ctx.db.insert("capstones", { userId: user._id, status: "draft", cleanSheetId: args.storageId, cleanSheetName: args.fileName });
    return null;
  },
});

export const submit = mutation({
  args: { note: v.string() },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const c = await mineOrNull(ctx, user._id);
    if (!editable(c)) throw new ConvexError({ code: "CONFLICT", message: "Your portfolio is already submitted" });
    const list = await checklist(ctx, user._id, c);
    if (list.itemsFilled < list.itemsTotal) {
      throw new ConvexError({ code: "BAD_REQUEST", message: `Fill all ${list.itemsTotal} blueprint items first (${list.itemsFilled} done)` });
    }
    if (!list.hasCleanSheet) throw new ConvexError({ code: "BAD_REQUEST", message: "Upload your completed Clean Sheet first" });
    if (!list.hasLaunchPlan) throw new ConvexError({ code: "BAD_REQUEST", message: "Submit your 12-month launch plan in course 4.3 first" });
    const fields = {
      status: "submitted" as const,
      note: args.note.trim().slice(0, 4000) || undefined,
      submittedAt: new Date().toISOString(),
      items: list.items,
      launchPlan: list.launchPlan,
    };
    if (c) await ctx.db.patch("capstones", c._id, fields);
    else await ctx.db.insert("capstones", { userId: user._id, ...fields });
    return null;
  },
});

// ---- Lecturer ----

export const queue = query({
  args: { status: capstoneStatusValidator },
  handler: async (ctx, args) => {
    await requireStaff(ctx);
    const rows = await ctx.db.query("capstones").withIndex("by_status", (q) => q.eq("status", args.status)).take(50);
    return await Promise.all(
      rows.map(async (c) => {
        const s = await ctx.db.get("users", c.userId);
        return { ...(await shape(ctx, c)), studentName: s?.displayName ?? s?.name ?? s?.email ?? "Student" };
      }),
    );
  },
});

async function staffCapstone(ctx: MutationCtx, id: Id<"capstones">) {
  const staff = await requireStaff(ctx);
  const c = await ctx.db.get("capstones", id);
  if (!c) throw new ConvexError({ code: "NOT_FOUND", message: "Portfolio not found" });
  if (c.userId === staff._id) throw new ConvexError({ code: "FORBIDDEN", message: "You cannot review your own portfolio" });
  return { staff, c, staffName: staff.name ?? staff.email ?? "Lecturer" };
}

export const review = mutation({
  args: {
    capstoneId: v.id("capstones"),
    proofs: v.array(v.object({ met: v.boolean(), feedback: v.string() })),
    overallFeedback: v.string(),
    decision: v.union(v.literal("reviewed"), v.literal("changes_requested")),
  },
  handler: async (ctx, args) => {
    const { staff, c, staffName } = await staffCapstone(ctx, args.capstoneId);
    if (c.status !== "submitted" && c.status !== "reviewed") throw new ConvexError({ code: "CONFLICT", message: "This portfolio is not awaiting review" });
    if (args.proofs.length !== PROOFS.length) throw new ConvexError({ code: "BAD_REQUEST", message: "Review all five proofs" });
    if (args.proofs.some((p) => !p.feedback.trim())) throw new ConvexError({ code: "BAD_REQUEST", message: "Leave feedback on each proof" });
    if (args.decision === "reviewed" && args.proofs.some((p) => !p.met)) {
      throw new ConvexError({ code: "BAD_REQUEST", message: "All five proofs must be met to move to the defence. Otherwise request changes." });
    }
    await ctx.db.patch("capstones", c._id, {
      proofs: args.proofs.map((p) => ({ met: p.met, feedback: p.feedback.trim() })),
      overallFeedback: args.overallFeedback.trim() || undefined,
      status: args.decision,
      reviewerId: staff._id,
      reviewerName: staffName,
    });
    const title = args.decision === "reviewed" ? "Portfolio reviewed: your defence is next" : "Portfolio returned with feedback";
    await notify(ctx, c.userId, "reviews", title, args.overallFeedback.trim() || "Open your capstone to read the feedback.", "/blueprint?tab=capstone");
    return null;
  },
});

export const scheduleDefence = mutation({
  args: { capstoneId: v.id("capstones"), at: v.string(), url: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const { c } = await staffCapstone(ctx, args.capstoneId);
    if (c.status !== "reviewed" && c.status !== "defence_scheduled") throw new ConvexError({ code: "CONFLICT", message: "Review the portfolio first" });
    if (Number.isNaN(Date.parse(args.at))) throw new ConvexError({ code: "BAD_REQUEST", message: "Choose a date and time" });
    const url = args.url?.trim() || undefined;
    if (url && !/^https?:\/\//i.test(url)) throw new ConvexError({ code: "BAD_REQUEST", message: "The meeting link must start with https://" });
    await ctx.db.patch("capstones", c._id, { status: "defence_scheduled", defenceAt: new Date(args.at).toISOString(), defenceUrl: url });
    await notify(ctx, c.userId, "classes", "Your Blueprint Defence is scheduled", "Open your capstone for the date, time and Zoom link. Dress your purpose and bring all you have written.", "/blueprint?tab=capstone");
    return null;
  },
});

// After the defence: sign off, mark the student Commissioned and issue the certificate.
export const signOff = mutation({
  args: { capstoneId: v.id("capstones") },
  handler: async (ctx, args) => {
    const { c } = await staffCapstone(ctx, args.capstoneId);
    if (c.status !== "defence_scheduled") throw new ConvexError({ code: "CONFLICT", message: "Schedule and hold the defence first" });
    const student = await ctx.db.get("users", c.userId);
    const course = (await ctx.db.query("courses").take(300)).find((x) => x.code === "4.4");
    if (!student || !course) throw new ConvexError({ code: "NOT_FOUND", message: "Student or course 4.4 not found" });
    const code = makeCode();
    const now = new Date().toISOString();
    await ctx.db.insert("certificates", {
      userId: student._id,
      programmeId: course.programmeId,
      code,
      studentName: student.displayName ?? student.name ?? student.email ?? "Student",
      programmeTitle: "Commissioned: School of Purpose Prophetic Blueprint Defence",
      issuedAt: now,
      kind: "commissioned",
    });
    await ctx.db.patch("capstones", c._id, { status: "commissioned", commissionedAt: now, certificateCode: code });
    await notify(ctx, student._id, "reviews", "You are Commissioned", "Congratulations. Your certificate is ready in Graduation Square.", "/results");
    return null;
  },
});
