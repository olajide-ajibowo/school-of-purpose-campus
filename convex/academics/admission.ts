import { ConvexError, v } from "convex/values";
import { mutation, query, type MutationCtx, type QueryCtx } from "../_generated/server";
import type { Doc, Id } from "../_generated/dataModel";
import { internal } from "../_generated/api";
import { getViewer, isAdminRole, requireAdmin, requireViewer } from "../lib/auth.ts";
import { hasAllAgreements, isEmail, isPhone } from "../lib/admission.ts";
import { notify } from "../lib/notify.ts";
import { pricingOf, startingAccess } from "../lib/access.ts";
import { applyEarlierPayments } from "../lib/paymentFlow.ts";
import { admitRepeat } from "./repeat.ts";

const bad = (message: string) => new ConvexError({ code: "BAD_REQUEST", message });

const clip = (t: string | undefined, max: number): string | undefined => {
  const x = t?.trim().slice(0, max);
  return x ? x : undefined;
};

const CODE_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function makeLetterCode(): string {
  let out = "ADM-";
  for (let i = 0; i < 8; i++) out += CODE_CHARS[Math.floor(Math.random() * CODE_CHARS.length)];
  return out;
}

// Unpaid places whose payment deadline has passed no longer hold a seat, so no cron is needed to release them.
async function seatsTaken(ctx: QueryCtx, cohort: Doc<"cohorts">): Promise<number> {
  const nowIso = new Date().toISOString();
  const taken = await ctx.db
    .query("enrolments")
    .withIndex("by_cohort", (q) => q.eq("cohortId", cohort._id))
    .take(cohort.capacity + 200);
  return taken.filter((e) => !(e.accessStatus === "pendingPayment" && e.paymentDueAt && e.paymentDueAt < nowIso)).length;
}

// Seats are counted from enrolments, so a cohort cannot be overfilled by many approvals at once.
export async function enrolInCohort(ctx: MutationCtx, user: Doc<"users">, cohort: Doc<"cohorts">): Promise<Id<"enrolments">> {
  const already = await ctx.db
    .query("enrolments")
    .withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id).eq("cohortId", cohort._id))
    .unique();
  if (already && already.status !== "withdrawn") return already._id;
  if ((await seatsTaken(ctx, cohort)) >= cohort.capacity) throw new ConvexError({ code: "CONFLICT", message: "This cohort is full" });
  // Admitted again after a decline or withdrawal: the old place comes back.
  if (already) {
    await ctx.db.patch("enrolments", already._id, { status: "active", closedReason: undefined });
    return already._id;
  }
  if ((await seatsTaken(ctx, cohort)) >= cohort.capacity) throw new ConvexError({ code: "CONFLICT", message: "This cohort is full" });
  const programme = await ctx.db.get("programmes", cohort.programmeId);
  const enrolmentId = await ctx.db.insert("enrolments", {
    userId: user._id,
    cohortId: cohort._id,
    programmeId: cohort.programmeId,
    status: "active",
    ...startingAccess(pricingOf(programme)),
  });
  const created = await ctx.db.get("enrolments", enrolmentId);
  if (created && created.accessStatus === "pendingPayment") await applyEarlierPayments(ctx, created);
  return enrolmentId;
}

type LetterKind = "provisional" | "final";
const kindOf = (l: Doc<"admissionLetters">): LetterKind => l.kind ?? "provisional";

async function lettersOf(ctx: QueryCtx, applicationId: Id<"admissionApplications">) {
  return await ctx.db.query("admissionLetters").withIndex("by_application", (q) => q.eq("applicationId", applicationId)).take(5);
}

async function summarise(ctx: QueryCtx, letter: Doc<"admissionLetters">) {
  return {
    kind: kindOf(letter),
    code: letter.code,
    issuedAt: letter.issuedAt,
    emailedAt: letter.emailedAt ?? null,
    emailError: letter.emailError ?? null,
    pdfUrl: letter.pdfId ? await ctx.storage.getUrl(letter.pdfId) : null,
  };
}

// Both letters for a form; `letter` is the most recent one (final once given, otherwise provisional).
async function letterFor(ctx: QueryCtx, applicationId: Id<"admissionApplications">) {
  const rows = await lettersOf(ctx, applicationId);
  const provisional = rows.find((l) => kindOf(l) === "provisional");
  const final = rows.find((l) => kindOf(l) === "final");
  return {
    provisional: provisional ? await summarise(ctx, provisional) : null,
    final: final ? await summarise(ctx, final) : null,
  };
}

// What the form can fill in with one click: saved details first, then the sign-in account.
export const prefill = query({
  args: { cohortId: v.id("cohorts") },
  handler: async (ctx, args) => {
    const user = await getViewer(ctx);
    if (!user) return null;
    const cohort = await ctx.db.get("cohorts", args.cohortId);
    if (!cohort) return null;
    const programme = await ctx.db.get("programmes", cohort.programmeId);
    const existing = await ctx.db
      .query("admissionApplications")
      .withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id).eq("cohortId", args.cohortId))
      .unique();
    const enrolled = await ctx.db
      .query("enrolments")
      .withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id).eq("cohortId", args.cohortId))
      .unique();
    return {
      cohort: { _id: cohort._id, name: cohort.name, startDate: cohort.startDate, endDate: cohort.endDate, isOpen: cohort.isOpen },
      programmeTitle: programme?.title ?? "",
      known: {
        fullName: user.name ?? user.displayName ?? "",
        email: user.email ?? "",
        phone: user.phone ?? "",
        whatsapp: user.whatsapp ?? "",
        country: user.country ?? "",
      },
      submitted: existing !== null,
      status: existing?.status ?? null,
      declineReason: existing?.declineReason ?? null,
      withdrawReason: existing?.withdrawReason ?? null,
      repeat: !!existing?.repeatOf,
      letters: existing ? await letterFor(ctx, existing._id) : { provisional: null, final: null },
      enrolled: enrolled !== null,
    };
  },
});

// Status of the viewer's forms, keyed by cohort, for the Admissions page buttons.
export const myStatuses = query({
  args: {},
  handler: async (ctx) => {
    const user = await getViewer(ctx);
    if (!user) return {};
    const apps = await ctx.db
      .query("admissionApplications")
      .withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id))
      .take(50);
    const out: Record<string, Doc<"admissionApplications">["status"]> = {};
    for (const a of apps) out[a.cohortId] = a.status;
    return out;
  },
});

export async function notifyAdmins(ctx: MutationCtx, title: string, body: string) {
  const people = await ctx.db.query("users").take(300);
  for (const a of people.filter((u) => isAdminRole(u.role))) {
    await notify(ctx, a._id, "messages", title, body, "/admin?tab=admissions");
  }
}

export const submit = mutation({
  args: {
    cohortId: v.id("cohorts"),
    fullName: v.string(),
    email: v.string(),
    phone: v.string(),
    whatsapp: v.string(),
    country: v.string(),
    occupation: v.optional(v.string()),
    church: v.optional(v.string()),
    howHeard: v.optional(v.string()),
    otherInfo: v.optional(v.string()),
    agreements: v.array(v.string()),
    isAdult: v.optional(v.boolean()),
    guardianName: v.optional(v.string()),
    guardianPhone: v.optional(v.string()),
    guardianEmail: v.optional(v.string()),
    guardianConsent: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const user = await requireViewer(ctx);
    const cohort = await ctx.db.get("cohorts", args.cohortId);
    if (!cohort || !cohort.isOpen) throw bad("This cohort is not open for admission");

    const fullName = clip(args.fullName, 80);
    const email = clip(args.email, 120);
    const phone = clip(args.phone, 24);
    const whatsapp = clip(args.whatsapp, 24);
    const country = clip(args.country, 60);
    if (!fullName) throw bad("Please enter your full name");
    if (!email || !isEmail(email)) throw bad("Please enter a valid email address");
    if (!phone || !isPhone(phone)) throw bad("Please enter a valid phone number");
    if (!whatsapp || !isPhone(whatsapp)) throw bad("Please enter a valid WhatsApp number");
    if (!country) throw bad("Please enter your country");
    if (!hasAllAgreements(args.agreements)) throw bad("Please tick every agreement to continue");
    let guardian: Doc<"admissionApplications">["guardian"];
    if (args.isAdult === false) {
      const name = clip(args.guardianName, 80);
      const gPhone = clip(args.guardianPhone, 24);
      const gEmail = clip(args.guardianEmail, 120);
      if (!name) throw bad("Please enter your parent or guardian's full name");
      if (!gPhone || !isPhone(gPhone)) throw bad("Please enter a valid phone number for your parent or guardian");
      if (gEmail && !isEmail(gEmail)) throw bad("Please enter a valid email for your parent or guardian");
      if (!args.guardianConsent) throw bad("Your parent or guardian must tick their consent to continue");
      guardian = { name, phone: gPhone, email: gEmail, consentAt: new Date().toISOString() };
    }

    const fields = {
      fullName,
      email,
      phone,
      whatsapp,
      country,
      occupation: clip(args.occupation, 80),
      church: clip(args.church, 120),
      howHeard: clip(args.howHeard, 60),
      otherInfo: clip(args.otherInfo, 2000),
      agreedAt: new Date().toISOString(),
      isAdult: args.isAdult,
      guardian,
    };
    const existing = await ctx.db
      .query("admissionApplications")
      .withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id).eq("cohortId", cohort._id))
      .unique();
    const enrolled = await ctx.db
      .query("enrolments")
      .withIndex("by_user_and_cohort", (q) => q.eq("userId", user._id).eq("cohortId", cohort._id))
      .unique();
    // A full cohort turns new forms away; seats are only taken when an admin approves.
    if (!enrolled && !existing && (await seatsTaken(ctx, cohort)) >= cohort.capacity) {
      throw new ConvexError({ code: "CONFLICT", message: "This cohort is full" });
    }
    if (existing) {
      // Updating details keeps an approval; a declined or withdrawn form goes back to the admins as a reapplication.
      const reapplying = existing.status === "declined" || existing.status === "withdrawn";
      const status = reapplying ? "submitted" : existing.status;
      await ctx.db.patch("admissionApplications", existing._id, {
        ...fields,
        status,
        ...(reapplying ? { reapplications: (existing.reapplications ?? 0) + 1, reappliedAt: new Date().toISOString() } : {}),
      });
      if (reapplying) await notifyAdmins(ctx, "Reapplication", `${fullName} has reapplied for ${cohort.name}. Open Admissions to review the form.`);
      else if (status === "submitted") await notifyAdmins(ctx, "Admission form updated", `${fullName} updated their admission form for ${cohort.name}.`);
    } else {
      await ctx.db.insert("admissionApplications", { ...fields, userId: user._id, cohortId: cohort._id, programmeId: cohort.programmeId, status: "submitted" });
      await notifyAdmins(ctx, "New admission form", `${fullName} applied for ${cohort.name}. Open Admissions to approve.`);
    }

    // Tell the guardian, so a consent given without them knowing comes to light (NDPA s.31(2)).
    if (guardian?.email) {
      await ctx.scheduler.runAfter(0, internal.emails.send.guardianNotice, { to: guardian.email, guardianName: guardian.name, applicantName: fullName, cohortName: cohort.name });
    }

    // Remember contact details for next time; sign-in name and email are left as they are.
    await ctx.db.patch("users", user._id, { phone, whatsapp, country, name: user.name ?? fullName });
    return null;
  },
});

async function interviewFor(ctx: QueryCtx, app: Doc<"admissionApplications">) {
  const booking = await ctx.db
    .query("interviewBookings")
    .withIndex("by_user_and_cohort", (q) => q.eq("userId", app.userId).eq("cohortId", app.cohortId))
    .unique();
  const slot = booking ? await ctx.db.get("interviewSlots", booking.slotId) : null;
  return slot ? { startsAt: slot.startsAt, durationMinutes: slot.durationMinutes } : null;
}

async function withLetters(ctx: QueryCtx, apps: Doc<"admissionApplications">[]) {
  return await Promise.all(
    apps.map(async (app) => {
      const cohort = await ctx.db.get("cohorts", app.cohortId);
      return { app, cohortName: cohort?.name ?? "", letters: await letterFor(ctx, app._id), interview: await interviewFor(ctx, app) };
    }),
  );
}

export const listForCohort = query({
  args: { cohortId: v.id("cohorts") },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const apps = await ctx.db
      .query("admissionApplications")
      .withIndex("by_cohort", (q) => q.eq("cohortId", args.cohortId))
      .order("desc")
      .take(200);
    return await withLetters(ctx, apps);
  },
});

export const listByStatus = query({
  args: { status: v.union(v.literal("submitted"), v.literal("approved"), v.literal("admitted"), v.literal("declined"), v.literal("withdrawn")) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const apps = await ctx.db
      .query("admissionApplications")
      .withIndex("by_status", (q) => q.eq("status", args.status))
      .order("desc")
      .take(100);
    return await withLetters(ctx, apps);
  },
});

// The letter carries the school owner's signature, falling back to the approving admin's.
async function signerAssets(ctx: MutationCtx, approver: Doc<"users">) {
  const rows = await ctx.db.query("staffAssets").order("desc").take(50);
  const owners = new Map<Id<"users">, Doc<"users"> | null>();
  for (const r of rows) if (!owners.has(r.userId)) owners.set(r.userId, await ctx.db.get("users", r.userId));
  const ownerSig = rows.find((r) => r.kind === "signature" && owners.get(r.userId)?.role === "owner");
  const sig = ownerSig ?? rows.find((r) => r.kind === "signature" && r.userId === approver._id);
  const signer = sig ? owners.get(sig.userId) ?? approver : approver;
  const stamp = rows.find((r) => r.kind === "stamp" && owners.get(r.userId)?.role === "owner") ?? rows.find((r) => r.kind === "stamp");
  return {
    signerName: signer.name ?? signer.displayName ?? "School of Purpose",
    signatureId: sig?.storageId,
    stampId: stamp?.storageId,
  };
}

async function issueLetter(ctx: MutationCtx, admin: Doc<"users">, app: Doc<"admissionApplications">, cohort: Doc<"cohorts">, kind: LetterKind) {
  // One letter of each kind per form: issuing again re-sends the same letter.
  const existing = (await lettersOf(ctx, app._id)).find((l) => kindOf(l) === kind);
  const programme = await ctx.db.get("programmes", app.programmeId);
  const letterId =
    existing?._id ??
    (await ctx.db.insert("admissionLetters", {
      applicationId: app._id,
      userId: app.userId,
      kind,
      code: makeLetterCode(),
      fullName: app.fullName,
      email: app.email,
      programmeTitle: programme?.title ?? "School of Purpose Programme",
      cohortName: cohort.name,
      startDate: cohort.startDate,
      endDate: cohort.endDate,
      issuedAt: new Date().toISOString(),
      ...(await signerAssets(ctx, admin)),
    }));
  await ctx.scheduler.runAfter(0, internal.emails.admissionLetter.issue, { letterId });
}

async function loadForm(ctx: MutationCtx, applicationId: Id<"admissionApplications">) {
  const app = await ctx.db.get("admissionApplications", applicationId);
  if (!app) throw new ConvexError({ code: "NOT_FOUND", message: "Form not found" });
  const [student, cohort] = await Promise.all([ctx.db.get("users", app.userId), ctx.db.get("cohorts", app.cohortId)]);
  if (!student || !cohort) throw new ConvexError({ code: "NOT_FOUND", message: "Student or cohort not found" });
  return { app, student, cohort };
}

const adminName = (admin: Doc<"users">) => admin.name ?? admin.displayName ?? "Admin";

// Step 1: provisional admission. The student is enrolled and gets a provisional letter; the interview is still to come.
export const approve = mutation({
  args: { applicationId: v.id("admissionApplications") },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const { app, student, cohort } = await loadForm(ctx, args.applicationId);
    if (app.status === "admitted") throw bad("This student already has final admission.");
    // A student repeating the classes is already known to the school: no letter or interview.
    if (app.repeatOf) {
      await enrolInCohort(ctx, student, cohort);
      await admitRepeat(ctx, app, cohort, adminName(admin));
      return null;
    }
    await enrolInCohort(ctx, student, cohort);
    await ctx.db.patch("admissionApplications", app._id, {
      status: "approved",
      decidedAt: new Date().toISOString(),
      decidedByName: adminName(admin),
      declineReason: undefined,
    });
    await reinstateLetters(ctx, app._id);
    await issueLetter(ctx, admin, app, cohort, "provisional");
    // The letter email carries the news, so the notification stays in the app.
    await notify(ctx, app.userId, "reviews", "Provisional admission", `Congratulations! You have been given provisional admission to ${cohort.name}. Your provisional letter is on its way to ${app.email}. Please book your admission interview.`, `/admissions/apply/${cohort._id}`, undefined, { email: "none" });
    return null;
  },
});

// Step 2: after the interview, the admin gives final admission and the final letter is issued.
export const admitFinal = mutation({
  args: { applicationId: v.id("admissionApplications") },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const { app, student, cohort } = await loadForm(ctx, args.applicationId);
    if (app.status !== "approved" && app.status !== "admitted") throw bad("Give provisional admission first. Final admission comes after the interview.");
    await enrolInCohort(ctx, student, cohort);
    await ctx.db.patch("admissionApplications", app._id, { status: "admitted", admittedAt: new Date().toISOString(), admittedByName: adminName(admin) });
    await issueLetter(ctx, admin, app, cohort, "final");
    await notify(ctx, app.userId, "reviews", "Final admission confirmed", `Congratulations! Following your interview, your admission to ${cohort.name} is now final. Your final admission letter is on its way to ${app.email}.${(await ctx.db.query("schoolSettings").first())?.handbookStorageId ? " The student handbook is now open to you on your Admissions page." : ""}`, `/admissions/apply/${cohort._id}`, undefined, { email: "none" });
    return null;
  },
});

async function programmeTitleOf(ctx: QueryCtx, app: Doc<"admissionApplications">) {
  return (await ctx.db.get("programmes", app.programmeId))?.title ?? "the School of Purpose programme";
}

// Letters of a declined or withdrawn admission stop verifying; admitting again makes them valid again.
async function revokeLetters(ctx: MutationCtx, applicationId: Id<"admissionApplications">) {
  const now = new Date().toISOString();
  for (const l of await lettersOf(ctx, applicationId)) if (!l.revokedAt) await ctx.db.patch("admissionLetters", l._id, { revokedAt: now });
}
async function reinstateLetters(ctx: MutationCtx, applicationId: Id<"admissionApplications">) {
  for (const l of await lettersOf(ctx, applicationId)) if (l.revokedAt) await ctx.db.patch("admissionLetters", l._id, { revokedAt: undefined });
}

// Ends the student's place in the cohort, keeping the record of what they did.
async function closePlace(ctx: MutationCtx, app: Doc<"admissionApplications">, reason: string) {
  const e = await ctx.db
    .query("enrolments")
    .withIndex("by_user_and_cohort", (q) => q.eq("userId", app.userId).eq("cohortId", app.cohortId))
    .unique();
  if (e && e.status !== "withdrawn") await ctx.db.patch("enrolments", e._id, { status: "withdrawn", closedReason: reason });
}

const reapplyNote = "You are welcome to reapply. Open your admission page, update your form and send it again, or choose another intake on the Admissions page.";

// Decline a new form, or a provisional admission (for example after the interview).
// Final admissions are withdrawn instead, so the record says what happened.
export const decline = mutation({
  args: { applicationId: v.id("admissionApplications"), reason: v.optional(v.string()) },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const app = await ctx.db.get("admissionApplications", args.applicationId);
    if (!app) throw new ConvexError({ code: "NOT_FOUND", message: "Form not found" });
    if (app.status === "admitted") throw bad("This student has final admission. Use Withdraw admission instead.");
    if (app.status === "declined" || app.status === "withdrawn") throw bad("This form has already been closed.");
    const wasProvisional = app.status === "approved";
    const reason = clip(args.reason, 500);
    if (wasProvisional) {
      await closePlace(ctx, app, "Provisional admission declined");
      await revokeLetters(ctx, app._id);
    }
    await ctx.db.patch("admissionApplications", app._id, {
      status: "declined",
      decidedAt: new Date().toISOString(),
      decidedByName: adminName(admin),
      declineReason: reason,
    });
    const cohort = await ctx.db.get("cohorts", app.cohortId);
    const what = `${await programmeTitleOf(ctx, app)}${cohort ? ` (${cohort.name})` : ""}`;
    const lead = wasProvisional
      ? `We are sorry to tell you that your provisional admission to ${what} has not been confirmed.`
      : `Thank you for applying. We are sorry to tell you that your admission form for ${what} was not approved this time.`;
    await notify(
      ctx, app.userId, "reviews",
      wasProvisional ? "Your provisional admission was not confirmed" : "Update on your admission form",
      `${lead}${reason ? `\n\nReason: ${reason}` : ""}\n\n${reapplyNote}`,
      `/admissions/apply/${app.cohortId}`, undefined, { email: "always", to: app.email },
    );
    return null;
  },
});

// Staff: take back a provisional or final admission. The place ends, the letters stop verifying,
// and the student is told by email and in the app. They can reapply later.
export const withdraw = mutation({
  args: { applicationId: v.id("admissionApplications"), reason: v.string() },
  handler: async (ctx, args) => {
    const admin = await requireAdmin(ctx);
    const app = await ctx.db.get("admissionApplications", args.applicationId);
    if (!app) throw new ConvexError({ code: "NOT_FOUND", message: "Form not found" });
    if (app.status !== "approved" && app.status !== "admitted") throw bad("Only a provisional or final admission can be withdrawn.");
    const reason = clip(args.reason, 500);
    if (!reason) throw bad("Give a short reason. The student will see it.");
    await closePlace(ctx, app, "Admission withdrawn");
    await revokeLetters(ctx, app._id);
    await ctx.db.patch("admissionApplications", app._id, {
      status: "withdrawn",
      withdrawnAt: new Date().toISOString(),
      withdrawnByName: adminName(admin),
      withdrawReason: reason,
    });
    const cohort = await ctx.db.get("cohorts", app.cohortId);
    const what = `${await programmeTitleOf(ctx, app)}${cohort ? ` (${cohort.name})` : ""}`;
    await notify(
      ctx, app.userId, "reviews", "Your admission has been withdrawn",
      `The school has withdrawn your admission to ${what}.\n\nReason: ${reason}\n\nYour access to the classes for this intake has ended. If you believe this is a mistake, please reply to this email or contact the school. ${reapplyNote}`,
      `/admissions/apply/${app.cohortId}`, undefined, { email: "always", to: app.email },
    );
    return null;
  },
});

export const resendLetter = mutation({
  args: { applicationId: v.id("admissionApplications"), kind: v.union(v.literal("provisional"), v.literal("final")) },
  handler: async (ctx, args) => {
    await requireAdmin(ctx);
    const letter = (await lettersOf(ctx, args.applicationId)).find((l) => kindOf(l) === args.kind);
    if (!letter) throw new ConvexError({ code: "NOT_FOUND", message: "No letter has been issued for this form" });
    await ctx.scheduler.runAfter(0, internal.emails.admissionLetter.issue, { letterId: letter._id });
    return null;
  },
});

// Public: confirms an admission letter is genuine without exposing contact details.
export const verifyLetter = query({
  args: { code: v.string() },
  handler: async (ctx, args) => {
    const l = await ctx.db.query("admissionLetters").withIndex("by_code", (q) => q.eq("code", args.code.trim().toUpperCase())).unique();
    if (!l) return null;
    return { code: l.code, kind: kindOf(l), fullName: l.fullName, programmeTitle: l.programmeTitle, cohortName: l.cohortName, issuedAt: l.issuedAt, revoked: !!l.revokedAt };
  },
});
