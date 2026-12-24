import { unitTally } from "./lib/lessonCount.ts";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import type { Doc, Id } from "./_generated/dataModel";
import { getViewer, requireAdmin, requireViewer } from "./lib/auth.ts";
import { liveCourses, liveLessons } from "./lib/visibility.ts";
import { isFinalExam } from "./lib/programmeCompletion.ts";

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

function makeCode(): string {
  let out = "SOP-";
  for (let i = 0; i < 8; i++) {
    out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  }
  return out;
}

// The certificate fee in kobo and cents, or null when the certificate is free.
export function certificateFeeOf(p: Doc<"programmes">): { ngn: number; usd: number } | null {
  const f = p.certificateFee;
  return f && (f.ngn > 0 || f.usd > 0) ? f : null;
}

export async function certificatePayment(ctx: QueryCtx | MutationCtx, userId: Id<"users">, programmeId: Id<"programmes">) {
  const rows = await ctx.db.query("payments").withIndex("by_user", (q) => q.eq("userId", userId)).order("desc").take(100);
  return rows.find((r) => r.offeringType === "certificate" && r.programmeId === programmeId && r.status === "success") ?? null;
}

// The name on the certificate is the full name given at admission, when there is one.
async function legalName(ctx: MutationCtx, user: Doc<"users">, programmeId: Id<"programmes">): Promise<{ name: string; cohortName?: string }> {
  const apps = await ctx.db.query("admissionApplications").withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id)).take(20);
  const app = apps.filter((a) => a.programmeId === programmeId).sort((a, b) => b._creationTime - a._creationTime)[0];
  const enrolments = await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", user._id)).take(20);
  const enrolment = enrolments.filter((e) => e.programmeId === programmeId).sort((a, b) => b._creationTime - a._creationTime)[0];
  const cohort = enrolment ? await ctx.db.get("cohorts", enrolment.cohortId) : null;
  const name = (app?.fullName || user.name || user.email || "Student").trim();
  return { name, cohortName: cohort?.name };
}

export async function issueCertificate(
  ctx: MutationCtx,
  user: Doc<"users">,
  programmeId: Id<"programmes">,
  paymentId?: Id<"payments">,
): Promise<string> {
  return await issue(ctx, user, programmeId, paymentId);
}

async function issue(
  ctx: MutationCtx,
  user: Doc<"users">,
  programmeId: Id<"programmes">,
  paymentId?: Id<"payments">,
): Promise<string> {
  const programme = await ctx.db.get("programmes", programmeId);
  if (!programme) {
    throw new ConvexError({ code: "NOT_FOUND", message: "Programme not found" });
  }
  const existing = await ctx.db
    .query("certificates")
    .withIndex("by_user", (q) => q.eq("userId", user._id))
    .take(20);
  const dup = existing.find((c) => c.programmeId === programmeId && !c.kind);
  if (dup) return dup.code;
  const code = makeCode();
  const who = await legalName(ctx, user, programmeId);
  await ctx.db.insert("certificates", {
    userId: user._id,
    programmeId,
    code,
    studentName: who.name,
    programmeTitle: programme.title,
    issuedAt: new Date().toISOString(),
    cohortName: who.cohortName,
    paymentId,
  });
  return code;
}

// Eligible when every lesson is complete and every assessment is passed.
export async function isEligible(
  ctx: QueryCtx | MutationCtx,
  userId: Id<"users">,
  programmeId: Id<"programmes">,
): Promise<boolean> {
  const courses = await liveCourses(ctx, programmeId);
  const progress = await ctx.db
    .query("lessonProgress")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .take(1000);
  const done = new Set(progress.map((p) => p.lessonId));
  const subs = await ctx.db
    .query("submissions")
    .withIndex("by_user", (q) => q.eq("userId", userId))
    .take(1000);
  const passed = new Set(subs.filter((s) => s.passed).map((s) => s.assessmentId));
  let lessonCount = 0;
  for (const course of courses) {
    const lessons = await liveLessons(ctx, course._id);
    lessonCount += lessons.length;
    if (lessons.some((l) => !done.has(l._id))) return false;
    const assessments = await ctx.db
      .query("assessments")
      .withIndex("by_course", (q) => q.eq("courseId", course._id))
      .take(50);
    if (assessments.some((a) => !passed.has(a._id))) return false;
    // The programme's final exam, once opened by an admin, must be passed too.
    const exams = await ctx.db.query("exams").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(100);
    for (const exam of exams.filter((e) => e.published && isFinalExam(e))) {
      const attempts = await ctx.db.query("examAttempts").withIndex("by_user_and_exam", (q) => q.eq("userId", userId).eq("examId", exam._id)).take(20);
      if (!attempts.some((a) => a.passed === true)) return false;
    }
  }
  // A programme that includes the 4.4 capstone also needs the Blueprint Defence signed off.
  if (courses.some((c) => c.code === "4.4")) {
    const capstone = await ctx.db.query("capstones").withIndex("by_user", (q) => q.eq("userId", userId)).first();
    if (capstone?.status !== "commissioned") return false;
  }
  // A programme with no lessons yet can never be "complete".
  return lessonCount > 0;
}

// The four steps to a certificate, for the Graduation Square checklist. Read-only; isEligible stays the rule.
export const steps = query({
  args: { programmeId: v.id("programmes") },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const courses = await liveCourses(ctx, args.programmeId);
    const progress = await ctx.db.query("lessonProgress").withIndex("by_user", (q) => q.eq("userId", user._id)).take(1000);
    const done = new Set(progress.map((p) => p.lessonId));
    const subs = await ctx.db.query("submissions").withIndex("by_user", (q) => q.eq("userId", user._id)).take(1000);
    const passed = new Set(subs.filter((s) => s.passed).map((s) => s.assessmentId));
    let lessonsDone = 0, lessonsTotal = 0, assessDone = 0, assessTotal = 0, finalOpen = 0, finalPassed = 0;
    for (const course of courses) {
      const lessons = await liveLessons(ctx, course._id);
      // Count lessons the same way as everywhere else: parts of one lesson count once.
      const t = unitTally(lessons, done);
      lessonsTotal += t.total;
      lessonsDone += t.done;
      const assessments = await ctx.db.query("assessments").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(50);
      assessTotal += assessments.length;
      assessDone += assessments.filter((a) => passed.has(a._id)).length;
      const exams = await ctx.db.query("exams").withIndex("by_course", (q) => q.eq("courseId", course._id)).take(100);
      for (const exam of exams.filter((e) => e.published && isFinalExam(e))) {
        finalOpen += 1;
        const attempts = await ctx.db.query("examAttempts").withIndex("by_user_and_exam", (q) => q.eq("userId", user._id).eq("examId", exam._id)).take(20);
        if (attempts.some((a) => a.passed === true)) finalPassed += 1;
      }
    }
    const needsDefence = courses.some((c) => c.code === "4.4");
    const capstone = needsDefence ? await ctx.db.query("capstones").withIndex("by_user", (q) => q.eq("userId", user._id)).first() : null;
    return {
      lessons: { done: lessonsDone, total: lessonsTotal },
      assessments: { done: assessDone, total: assessTotal },
      finalExam: { open: finalOpen > 0, passed: finalOpen > 0 && finalPassed >= finalOpen },
      defence: { needed: needsDefence, done: capstone?.status === "commissioned", status: capstone?.status ?? null },
    };
  },
});

export const claim = mutation({
  args: { programmeId: v.id("programmes") },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    if (!(await isEligible(ctx, user._id, args.programmeId))) {
      throw new ConvexError({
        code: "FORBIDDEN",
        message:
          "Complete every lesson, pass every assessment and final exam, and defend your Prophetic Blueprint to earn your certificate",
      });
    }
    const programme = await ctx.db.get("programmes", args.programmeId);
    if (programme && certificateFeeOf(programme) && !(await certificatePayment(ctx, user._id, args.programmeId))) {
      throw new ConvexError({ code: "PAYMENT_REQUIRED", message: "Pay the certificate fee to receive your certificate." });
    }
    return await issue(ctx, user, args.programmeId);
  },
});

// What a student needs to know before claiming: are they eligible, what it costs and whether it is paid.
export const claimStatus = query({
  args: { programmeId: v.id("programmes") },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    const programme = await ctx.db.get("programmes", args.programmeId);
    if (!user || !programme) return null;
    const fee = certificateFeeOf(programme);
    const paid = fee ? !!(await certificatePayment(ctx, user._id, args.programmeId)) : true;
    return { eligible: await isEligible(ctx, user._id, args.programmeId), fee, paid };
  },
});

export const issueTo = mutation({
  args: { userId: v.id("users"), programmeId: v.id("programmes") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const user = await ctx.db.get("users", args.userId);
    if (!user) {
      throw new ConvexError({ code: "NOT_FOUND", message: "User not found" });
    }
    return await issue(ctx, user, args.programmeId);
  },
});

export const mine = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    return await ctx.db
      .query("certificates")
      .withIndex("by_user", (q) => q.eq("userId", user._id))
      .take(20);
  },
});

// Public: anyone can verify a certificate by its code.
export const verify = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    return await ctx.db
      .query("certificates")
      .withIndex("by_code", (q) => q.eq("code", args.code.trim().toUpperCase()))
      .unique();
  },
});

// Public: the signature, stamp and company details printed on certificates.
export const artwork = query({
  args: {},
  handler: async (ctx) => {
    const s = await ctx.db.query("schoolSettings").first();
    // Without a certificate-specific upload, use the school stamp and the owner's signature
    // already saved for Blueprint approvals and admission letters.
    const assets = await ctx.db.query("staffAssets").order("desc").take(100);
    const stamp = s?.stampStorageId ?? assets.find((a) => a.kind === "stamp")?.storageId;
    let signature = s?.signatureStorageId;
    if (!signature) {
      for (const a of assets.filter((x) => x.kind === "signature")) {
        const who = await ctx.db.get("users", a.userId);
        if (who?.role === "owner") { signature = a.storageId; break; }
      }
    }
    return {
      signatureUrl: signature ? await ctx.storage.getUrl(signature) : null,
      stampUrl: stamp ? await ctx.storage.getUrl(stamp) : null,
      signatoryName: s?.signatoryName || "Olajide Ajibowo",
      signatoryTitle: s?.signatoryTitle || "Founder",
      rcNumber: (s?.rcNumber ?? "").replace(/^RC\s*/i, ""),
    };
  },
});

export const artworkUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

export const saveArtwork = mutation({
  args: {
    signatureStorageId: v.optional(v.union(v.id("_storage"), v.null())),
    stampStorageId: v.optional(v.union(v.id("_storage"), v.null())),
    signatoryName: v.optional(v.string()),
    signatoryTitle: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const row = await ctx.db.query("schoolSettings").first();
    const patch: Partial<Doc<"schoolSettings">> = {};
    if (args.signatureStorageId !== undefined) patch.signatureStorageId = args.signatureStorageId ?? undefined;
    if (args.stampStorageId !== undefined) patch.stampStorageId = args.stampStorageId ?? undefined;
    if (args.signatoryName !== undefined) patch.signatoryName = args.signatoryName.trim().slice(0, 80);
    if (args.signatoryTitle !== undefined) patch.signatoryTitle = args.signatoryTitle.trim().slice(0, 80);
    for (const k of ["signatureStorageId", "stampStorageId"] as const) {
      const old = row?.[k];
      if (args[k] !== undefined && old && old !== args[k]) await ctx.storage.delete(old);
    }
    if (row) await ctx.db.patch("schoolSettings", row._id, patch);
    else await ctx.db.insert("schoolSettings", patch);
    return null;
  },
});

// Public: one certificate by code, with what the printed page needs.
export const byCode = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const c = await ctx.db.query("certificates").withIndex("by_code", (q) => q.eq("code", args.code.trim().toUpperCase())).unique();
    if (!c) return null;
    return { code: c.code, studentName: c.studentName, programmeTitle: c.programmeTitle, issuedAt: c.issuedAt, kind: c.kind ?? null, cohortName: c.cohortName ?? null };
  },
});
