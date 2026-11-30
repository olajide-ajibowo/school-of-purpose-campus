import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { getViewer, isAdminRole, requireViewer } from "../lib/auth.ts";
import { notify } from "../lib/notify.ts";
import { accessPaid, pricingOf } from "../lib/access.ts";

// A student who did not pass can ask to repeat the classes with a later intake of the same
// programme, instead of only retaking the exam. Staff approve it in Admissions like any form.

const bad = (message: string) => new ConvexError({ code: "BAD_REQUEST", message });

type Failed = { examId: Id<"exams">; title: string; best: number; passMark: number };

// Exams in the programme where the student has a marked attempt and has not yet passed.
async function failedExams(ctx: QueryCtx, userId: Id<"users">, programmeId: Id<"programmes">): Promise<Failed[]> {
  const courses = await ctx.db.query("courses").withIndex("by_programme", (q) => q.eq("programmeId", programmeId)).take(100);
  const out: Failed[] = [];
  for (const c of courses) {
    const exams = await ctx.db.query("exams").withIndex("by_course", (q) => q.eq("courseId", c._id)).take(20);
    // Closed exams were replaced and no longer count.
    for (const exam of exams.filter((e) => e.published)) {
      const attempts = await ctx.db.query("examAttempts").withIndex("by_user_and_exam", (q) => q.eq("userId", userId).eq("examId", exam._id)).take(20);
      const graded = attempts.filter((a) => a.status === "graded" && a.score !== undefined);
      if (graded.length === 0) continue;
      const best = Math.max(...graded.map((a) => a.score ?? 0));
      const passed = graded.some((a) => a.passed === true) || best >= exam.passMark;
      if (!passed) out.push({ examId: exam._id, title: exam.title, best, passMark: exam.passMark });
    }
  }
  return out;
}

async function openCohortsFor(ctx: QueryCtx, programmeId: Id<"programmes">, exclude: Id<"cohorts">) {
  const open = await ctx.db.query("cohorts").withIndex("by_isOpen", (q) => q.eq("isOpen", true)).take(50);
  return open
    .filter((c) => c.programmeId === programmeId && c._id !== exclude)
    .sort((a, b) => a.startDate.localeCompare(b.startDate))
    .map((c) => ({ _id: c._id, name: c.name, startDate: c.startDate, endDate: c.endDate }));
}

// For the student: programmes they have not passed, the exams behind it, and the intakes they can repeat with.
export const myOptions = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return [];
    const enrolments = (await ctx.db.query("enrolments").withIndex("by_user", (q) => q.eq("userId", user._id)).take(20))
      .filter((e) => e.status === "active" || e.status === "completed");
    const out = [];
    for (const e of enrolments) {
      const failed = await failedExams(ctx, user._id, e.programmeId);
      if (failed.length === 0) continue;
      const [programme, cohort] = await Promise.all([ctx.db.get("programmes", e.programmeId), ctx.db.get("cohorts", e.cohortId)]);
      const apps = await ctx.db.query("admissionApplications").withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id)).take(50);
      const request = apps.find((a) => a.repeatOf === e._id && (a.status === "submitted" || a.status === "declined"));
      const requestCohort = request ? await ctx.db.get("cohorts", request.cohortId) : null;
      const pricing = pricingOf(programme);
      const chargeable = pricing.accessType === "paid" || pricing.accessType === "payWhatYouCan";
      const paidBefore = accessPaid(e, new Date().toISOString());
      out.push({
        // What repeating costs: nothing, or the fee again (or the fee still owed for the first intake).
        repeatFee: !chargeable ? "none" : pricing.repeatPays || !paidBefore ? "pay" : "free",
        enrolmentId: e._id,
        programmeTitle: programme?.title ?? "your programme",
        cohortName: cohort?.name ?? "",
        failed,
        cohorts: await openCohortsFor(ctx, e.programmeId, e.cohortId),
        request: request ? { status: request.status, cohortName: requestCohort?.name ?? "", reason: request.declineReason ?? null } : null,
      });
    }
    return out;
  },
});

export const apply = mutation({
  args: { enrolmentId: v.id("enrolments"), cohortId: v.id("cohorts"), note: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const e = await ctx.db.get("enrolments", args.enrolmentId);
    if (!e || e.userId !== user._id) throw new ConvexError({ code: "NOT_FOUND", message: "Place not found" });
    const cohort = await ctx.db.get("cohorts", args.cohortId);
    if (!cohort || !cohort.isOpen || cohort.programmeId !== e.programmeId || cohort._id === e.cohortId) throw bad("Choose an open intake of the same programme.");
    if ((await failedExams(ctx, user._id, e.programmeId)).length === 0) throw bad("Repeating is for students who have not passed an exam in this programme.");

    // Contact details come from the earlier admission form, or the account.
    const earlier = (await ctx.db.query("admissionApplications").withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id)).take(50))
      .sort((a, b) => b._creationTime - a._creationTime);
    const from = earlier.find((a) => a.cohortId === e.cohortId) ?? earlier[0];
    const note = args.note?.trim().slice(0, 1000);
    const fields = {
      fullName: from?.fullName ?? user.name ?? user.displayName ?? "Student",
      email: from?.email ?? user.email ?? "",
      phone: from?.phone ?? user.phone ?? "",
      whatsapp: from?.whatsapp ?? user.whatsapp ?? "",
      country: from?.country ?? user.country ?? "",
      occupation: from?.occupation,
      church: from?.church,
      howHeard: "Repeating the classes",
      otherInfo: note || `Did not pass and would like to repeat the classes with ${cohort.name}.`,
      agreedAt: new Date().toISOString(),
      repeatOf: e._id,
    };
    if (!fields.email) throw bad("Add an email address to your account first.");
    const existing = earlier.find((a) => a.cohortId === cohort._id);
    if (existing) {
      if (existing.status === "approved" || existing.status === "admitted") throw bad("You already have a place in that intake.");
      await ctx.db.patch("admissionApplications", existing._id, { ...fields, status: "submitted", declineReason: undefined });
    } else {
      await ctx.db.insert("admissionApplications", { ...fields, userId: user._id, cohortId: cohort._id, programmeId: cohort.programmeId, status: "submitted" });
    }
    // Only one request at a time: an earlier one for another intake is closed.
    for (const a of earlier) {
      if (a.repeatOf === e._id && a.cohortId !== cohort._id && a.status === "submitted") {
        await ctx.db.patch("admissionApplications", a._id, { status: "declined", declineReason: "Replaced by a request for another intake." });
      }
    }
    const people = await ctx.db.query("users").take(300);
    for (const admin of people.filter((u) => isAdminRole(u.role))) {
      await notify(ctx, admin._id, "messages", "Request to repeat the classes", `${fields.fullName} did not pass and has asked to repeat the classes with ${cohort.name}. Open Admissions to approve.`, "/admin?tab=admissions");
    }
    return null;
  },
});

// Called from admission.approve for a repeat request: close the old place, give fresh exam attempts.
export async function admitRepeat(ctx: MutationCtx, app: Doc<"admissionApplications">, cohort: Doc<"cohorts">, byName: string) {
  if (!app.repeatOf) return;
  const old = await ctx.db.get("enrolments", app.repeatOf);
  if (old && old.cohortId !== cohort._id && old.status !== "withdrawn") {
    await ctx.db.patch("enrolments", old._id, { status: "withdrawn", closedReason: `Repeating with ${cohort.name}` });
  }
  // Paid programmes: unless the programme says repeaters pay again, a student who paid for the
  // first intake repeats free. Someone who never finished paying still has the fee to pay.
  const programme = await ctx.db.get("programmes", app.programmeId);
  const pricing = pricingOf(programme);
  const fresh = await ctx.db.query("enrolments").withIndex("by_user_and_cohort", (q) => q.eq("userId", app.userId).eq("cohortId", cohort._id)).unique();
  const paidBefore = !!old && accessPaid(old, new Date().toISOString());
  const repeatFree = !pricing.repeatPays && paidBefore;
  if (fresh && repeatFree && fresh.accessStatus && fresh.accessStatus !== "active") {
    await ctx.db.patch("enrolments", fresh._id, { accessStatus: "active", source: old?.source ?? "paid", paymentDueAt: undefined, graceUntil: undefined, nextPartDueAt: undefined });
  }
  const needsPayment = !!fresh && (fresh.accessStatus === "pendingPayment" || fresh.accessStatus === "partiallyPaid") && !repeatFree;
  // A fresh set of attempts on every exam in the programme the student has already tried.
  const courses = await ctx.db.query("courses").withIndex("by_programme", (q) => q.eq("programmeId", app.programmeId)).take(100);
  for (const c of courses) {
    const exams = await ctx.db.query("exams").withIndex("by_course", (q) => q.eq("courseId", c._id)).take(20);
    for (const exam of exams) {
      const used = (await ctx.db.query("examAttempts").withIndex("by_user_and_exam", (q) => q.eq("userId", app.userId).eq("examId", exam._id)).take(50)).length;
      if (used === 0) continue;
      const row = await ctx.db.query("examAllowances").withIndex("by_user_and_exam", (q) => q.eq("userId", app.userId).eq("examId", exam._id)).unique();
      // Extra equal to attempts used means a full set of new ones.
      const extra = Math.max(row?.extra ?? 0, used);
      if (row) await ctx.db.patch("examAllowances", row._id, { extra });
      else await ctx.db.insert("examAllowances", { userId: app.userId, examId: exam._id, extra });
    }
  }
  const now = new Date().toISOString();
  await ctx.db.patch("admissionApplications", app._id, { status: "admitted", decidedAt: now, decidedByName: byName, admittedAt: now, admittedByName: byName });
  await notify(
    ctx, app.userId, "reviews", `You're in: repeating the classes with ${cohort.name}`,
    `Your request to repeat the classes has been approved. You now have a place in ${cohort.name} (${cohort.startDate} to ${cohort.endDate}). Your earlier lessons stay marked as done, and your exams start again with a full set of attempts. ${needsPayment ? "Please pay the programme fee for this intake to open your lessons; the Pay button is on your Admissions page." : "Your new class timetable is in the Lecture Hall."}`,
    needsPayment ? `/admissions/apply/${cohort._id}` : "/classes", undefined, { email: "always", to: app.email },
  );
}
