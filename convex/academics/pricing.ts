import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { requireAdmin, requireViewer } from "../lib/auth.ts";
import { accessStatusOf, pricingOf } from "../lib/access.ts";
import { liveCourses } from "../lib/visibility.ts";
import { couponProblem, pricingProblem, pricingValidator, quote } from "../lib/pricing.ts";

const bad = (message: string) => new ConvexError({ code: "BAD_REQUEST", message });
const now = () => new Date().toISOString();

// Counts lessons (coded units, or plain lessons for older courses), never the video/notes items inside them.
async function programmeCounts(ctx: Parameters<typeof liveCourses>[0], programme: Doc<"programmes">) {
  const courses = (await liveCourses(ctx, programme._id)).filter((c) => c.section !== "electives");
  let lessons = 0;
  for (const c of courses) {
    const units = (await ctx.db.query("units").withIndex("by_course", (q) => q.eq("courseId", c._id)).take(60)).filter((u) => u.status === "published");
    if (units.length) {
      lessons += units.length;
      continue;
    }
    const items = await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", c._id)).take(100);
    lessons += items.filter((l) => !l.draft).length;
  }
  return { courses: courses.length, lessons, weeks: pricingOf(programme).durationWeeks };
}

// Public: the programme facts every page shows, read from the database so they always agree.
export const publicOfferings = query({
  args: {},
  handler: async (ctx) => {
    const programmes = (await ctx.db.query("programmes").take(50)).filter((p) => p.isPublished && !p.archived);
    const nowIso = now();
    return await Promise.all(
      programmes.map(async (p) => {
        const pricing = pricingOf(p);
        const earlyBird = pricing.earlyBirdPriceNgn !== undefined && !!pricing.earlyBirdEndsAt && nowIso < pricing.earlyBirdEndsAt;
        return {
          _id: p._id,
          title: p.title,
          counts: await programmeCounts(ctx, p),
          accessType: pricing.accessType,
          priceNgn: pricing.priceNgn,
          priceUsd: pricing.priceUsd ?? null,
          minimumAmountNgn: pricing.minimumAmountNgn ?? null,
          earlyBirdPriceNgn: earlyBird ? (pricing.earlyBirdPriceNgn ?? null) : null,
          earlyBirdEndsAt: earlyBird ? (pricing.earlyBirdEndsAt ?? null) : null,
          instalmentParts: pricing.instalments.length,
          payWithApplication: (pricing.accessType === "paid" || pricing.accessType === "payWhatYouCan") && pricing.paymentTiming === "withApplication",
        };
      }),
    );
  },
});

// Admin: every programme with its pricing settings.
export const adminPricing = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    const programmes = (await ctx.db.query("programmes").take(50)).filter((p) => !p.archived);
    return programmes.map((p) => ({ _id: p._id, title: p.title, isPublished: p.isPublished, pricing: pricingOf(p), certificateFee: p.certificateFee ?? { ngn: 0, usd: 0 } }));
  },
});

export const savePricing = mutation({
  args: { programmeId: v.id("programmes"), pricing: pricingValidator },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const programme = await ctx.db.get("programmes", args.programmeId);
    if (!programme) throw new ConvexError({ code: "NOT_FOUND", message: "Programme not found" });
    const problem = pricingProblem(args.pricing);
    if (problem) throw bad(problem);
    // Free and Campus Pass programmes carry no price fields, so old values cannot leak into a checkout.
    const p = args.pricing;
    const chargeable = p.accessType === "paid" || p.accessType === "payWhatYouCan";
    const clean = chargeable
      ? { ...p, instalments: p.accessType === "paid" ? p.instalments : p.instalments.slice(0, 1) }
      : { accessType: p.accessType, repeatPays: p.repeatPays, priceNgn: 0, paymentTiming: p.paymentTiming, paymentDeadlineDays: p.paymentDeadlineDays, instalments: p.instalments.slice(0, 1), durationWeeks: p.durationWeeks };
    await ctx.db.patch("programmes", programme._id, { pricing: clean });
    // Making a programme free opens it for students already waiting to pay or for a Pass.
    if (p.accessType === "free") {
      const cohorts = await ctx.db.query("cohorts").withIndex("by_programme", (q) => q.eq("programmeId", programme._id)).take(100);
      for (const c of cohorts) {
        const rows = await ctx.db.query("enrolments").withIndex("by_cohort", (q) => q.eq("cohortId", c._id)).take(2000);
        for (const e of rows) {
          if (accessStatusOf(e) === "pendingPayment") await ctx.db.patch("enrolments", e._id, { accessStatus: "active", source: "free" });
        }
      }
    }
    return null;
  },
});

// Admin: lets staff check what a student would pay, with or without a coupon.
export const previewQuote = query({
  args: { programmeId: v.id("programmes"), couponCode: v.optional(v.string()), currency: v.union(v.literal("NGN"), v.literal("USD")), passMember: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const programme = await ctx.db.get("programmes", args.programmeId);
    if (!programme) return null;
    const nowIso = now();
    const coupon = args.couponCode ? await findCoupon(ctx, args.couponCode) : null;
    const couponError = args.couponCode ? (coupon ? couponProblem(coupon, programme._id, nowIso) : "No coupon has that code.") : null;
    try {
      return { quote: quote(pricingOf(programme), { nowIso, currency: args.currency, passMember: args.passMember, coupon: couponError ? null : coupon }), couponError, error: null };
    } catch (e) {
      return { quote: null, couponError, error: e instanceof Error ? e.message : "Could not work out the price." };
    }
  },
});

// ---- Coupons ----

const normaliseCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");

async function findCoupon(ctx: Parameters<typeof liveCourses>[0], code: string) {
  return await ctx.db.query("coupons").withIndex("by_code", (q) => q.eq("code", normaliseCode(code))).unique();
}

export const listCoupons = query({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.db.query("coupons").order("desc").take(100);
  },
});

export const createCoupon = mutation({
  args: {
    code: v.string(),
    kind: v.union(v.literal("percent"), v.literal("fixed")),
    value: v.number(),
    maxUses: v.optional(v.number()),
    expiresAt: v.optional(v.string()),
    programmeIds: v.array(v.id("programmes")),
  },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const code = normaliseCode(args.code);
    if (!/^[A-Z0-9_-]{3,24}$/.test(code)) throw bad("Use 3 to 24 letters or numbers for the code.");
    if (await findCoupon(ctx, code)) throw new ConvexError({ code: "CONFLICT", message: "A coupon with this code already exists." });
    if (!Number.isInteger(args.value) || args.value <= 0) throw bad("Enter a discount above zero.");
    if (args.kind === "percent" && args.value > 100) throw bad("A percentage discount cannot be more than 100%.");
    if (args.maxUses !== undefined && (!Number.isInteger(args.maxUses) || args.maxUses < 1)) throw bad("Usage limit must be at least 1.");
    if (args.expiresAt && Number.isNaN(Date.parse(args.expiresAt))) throw bad("Enter a valid expiry date.");
    for (const id of args.programmeIds) if (!(await ctx.db.get("programmes", id))) throw bad("One of the programmes no longer exists.");
    await ctx.db.insert("coupons", { ...args, code, uses: 0, active: true, createdAt: now() });
    return null;
  },
});

export const setCouponActive = mutation({
  args: { couponId: v.id("coupons"), active: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    await ctx.db.patch("coupons", args.couponId, { active: args.active });
    return null;
  },
});

// ---- Preview lessons and cohort length ----

export const setLessonPreview = mutation({
  args: { lessonId: v.id("lessons"), isPreview: v.boolean() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const lesson = await ctx.db.get("lessons", args.lessonId);
    if (!lesson) throw new ConvexError({ code: "NOT_FOUND", message: "Lesson not found" });
    // A coded lesson is studied as video plus notes, so both parts share the preview setting.
    const siblings = lesson.unitId
      ? (await ctx.db.query("lessons").withIndex("by_course", (q) => q.eq("courseId", lesson.courseId)).take(200)).filter((l) => l.unitId === lesson.unitId)
      : [lesson];
    for (const l of siblings) await ctx.db.patch("lessons", l._id, { isPreview: args.isPreview || undefined });
    return null;
  },
});

export const setCohortDuration = mutation({
  args: { cohortId: v.id("cohorts"), durationWeeks: v.optional(v.number()), endDate: v.string() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const cohort = await ctx.db.get("cohorts", args.cohortId);
    if (!cohort) throw new ConvexError({ code: "NOT_FOUND", message: "Cohort not found" });
    if (args.durationWeeks !== undefined && (!Number.isInteger(args.durationWeeks) || args.durationWeeks < 1 || args.durationWeeks > 104)) throw bad("The length must be 1 to 104 weeks.");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(args.endDate) || args.endDate <= cohort.startDate) throw bad("The end date must be after the start date.");
    await ctx.db.patch("cohorts", cohort._id, { durationWeeks: args.durationWeeks, endDate: args.endDate });
    return null;
  },
});

// ---- Grant or remove access ----

export const studentsForAccess = query({
  args: { programmeId: v.id("programmes") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const cohorts = await ctx.db.query("cohorts").withIndex("by_programme", (q) => q.eq("programmeId", args.programmeId)).take(30);
    const rows = [];
    for (const cohort of cohorts) {
      const enrolments = await ctx.db.query("enrolments").withIndex("by_cohort", (q) => q.eq("cohortId", cohort._id)).take(300);
      for (const e of enrolments) {
        const user = await ctx.db.get("users", e.userId);
        const history = await ctx.db.query("accessGrants").withIndex("by_enrolment", (q) => q.eq("enrolmentId", e._id)).order("desc").take(3);
        rows.push({
          enrolmentId: e._id,
          cohortName: cohort.name,
          name: user?.displayName || user?.name || user?.email || "Student",
          email: user?.email ?? "",
          status: e.status,
          accessStatus: accessStatusOf(e),
          source: e.source ?? null,
          paymentDueAt: e.paymentDueAt ?? null,
          history: history.map((h) => ({ action: h.action, reason: h.reason, byName: h.byName, createdAt: h.createdAt, source: h.source ?? null })),
        });
      }
    }
    return rows;
  },
});

export const generateProofUploadUrl = mutation({
  args: {},
  handler: async (ctx) => {
    await requireAdmin(ctx);
    return await ctx.storage.generateUploadUrl();
  },
});

async function record(ctx: MutationCtx, admin: Doc<"users">, e: Doc<"enrolments">, fields: Omit<Doc<"accessGrants">, "_id" | "_creationTime" | "enrolmentId" | "userId" | "byUserId" | "byName" | "createdAt">) {
  await ctx.db.insert("accessGrants", { ...fields, enrolmentId: e._id, userId: e.userId, byUserId: admin._id, byName: admin.displayName || admin.name || "Admin", createdAt: now() });
}

export const grantAccess = mutation({
  args: {
    enrolmentId: v.id("enrolments"),
    source: v.union(v.literal("scholarship"), v.literal("admin"), v.literal("paid")),
    reason: v.string(),
    // Offline bank transfer: amount received in kobo, and the proof file.
    amount: v.optional(v.number()),
    proofStorageId: v.optional(v.id("_storage")),
    proofName: v.optional(v.string()),
  },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const e = await ctx.db.get("enrolments", args.enrolmentId);
    if (!e) throw new ConvexError({ code: "NOT_FOUND", message: "Student place not found" });
    const reason = args.reason.trim().slice(0, 500);
    if (reason.length < 3) throw bad("Write a short reason so there is a record.");
    if (args.source === "paid" && (!args.amount || args.amount <= 0)) throw bad("Enter the amount received for a bank transfer.");
    await ctx.db.patch("enrolments", e._id, {
      accessStatus: "active",
      source: args.source,
      paymentDueAt: undefined,
      graceUntil: undefined,
      // A place released after a missed deadline comes back.
      status: e.status === "withdrawn" ? "active" : e.status,
    });
    await record(ctx, admin, e, { action: "grant", source: args.source, reason, amount: args.amount, proofStorageId: args.proofStorageId, proofName: args.proofName });
    if (args.source === "paid" && args.amount && e.programmeId) {
      await ctx.db.insert("payments", {
        userId: e.userId,
        offeringType: "programme",
        offeringId: e.programmeId,
        programmeId: e.programmeId,
        cohortId: e.cohortId,
        enrolmentId: e._id,
        provider: "offline",
        reference: `SOP-OFFLINE-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
        amount: args.amount,
        currency: "NGN",
        status: "success",
        kind: "oneOff",
        paidAt: now(),
        createdAt: now(),
      });
    }
    return null;
  },
});

export const revokeAccess = mutation({
  args: { enrolmentId: v.id("enrolments"), reason: v.string() },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const e = await ctx.db.get("enrolments", args.enrolmentId);
    if (!e) throw new ConvexError({ code: "NOT_FOUND", message: "Student place not found" });
    const reason = args.reason.trim().slice(0, 500);
    if (reason.length < 3) throw bad("Write a short reason so there is a record.");
    // Work is never deleted; only the lessons close.
    await ctx.db.patch("enrolments", e._id, { accessStatus: "revoked" });
    await record(ctx, admin, e, { action: "revoke", reason });
    return null;
  },
});

// For the student: where their places stand on the payment side.
export const myAccess = query({
  args: {},
  handler: async (ctx) => {
    const me = await requireViewer(ctx);
    const rows = await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", me._id)).take(20);
    return await Promise.all(
      rows.map(async (e) => {
        const programme = await ctx.db.get("programmes", e.programmeId);
        return { enrolmentId: e._id as Id<"enrolments">, programmeTitle: programme?.title ?? "", accessStatus: accessStatusOf(e), paymentDueAt: e.paymentDueAt ?? null };
      }),
    );
  },
});

// The price of the certificate (not the classes). In kobo and cents; 0 and 0 makes it free.
export const setCertificateFee = mutation({
  args: { programmeId: v.id("programmes"), ngn: v.number(), usd: v.number() },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const programme = await ctx.db.get("programmes", args.programmeId);
    if (!programme) throw new ConvexError({ code: "NOT_FOUND", message: "Programme not found" });
    const ok = (n: number) => Number.isInteger(n) && n >= 0 && n <= 1_000_000_000;
    if (!ok(args.ngn) || !ok(args.usd)) throw bad("Enter amounts of zero or more.");
    if (args.ngn === 0 && args.usd > 0) throw bad("Set a naira price too. Students in Nigeria pay in naira.");
    await ctx.db.patch("programmes", programme._id, { certificateFee: { ngn: args.ngn, usd: args.usd } });
    return null;
  },
});

// Public: what each published programme's certificate costs, for the website.
export const certificateFees = query({
  args: {},
  handler: async (ctx) => {
    const programmes = (await ctx.db.query("programmes").take(50)).filter((p) => p.isPublished && !p.archived);
    return programmes.map((p) => ({ _id: p._id, title: p.title, fee: p.certificateFee && (p.certificateFee.ngn > 0 || p.certificateFee.usd > 0) ? p.certificateFee : null }));
  },
});
