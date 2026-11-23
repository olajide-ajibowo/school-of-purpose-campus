import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { AGREEMENTS } from "../lib/admission.ts";

const ALL = AGREEMENTS.map((a) => a.key);
const form = { fullName: "Grace Adeyemi", email: "grace@example.com", phone: "+234 801 234 5678", whatsapp: "+234 801 234 5678", country: "Nigeria", agreements: ALL };

async function setup() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|admin", role: "admin", name: "Registrar" });
    const student = await ctx.db.insert("users", { tokenIdentifier: "test|a", role: "student", email: "a@example.com", name: "Ada" });
    const programmeId = await ctx.db.insert("programmes", { title: "Purpose Foundations", description: "D", isPublished: true });
    const cohortId = await ctx.db.insert("cohorts", { programmeId, name: "C1", startDate: "2026-11-01", endDate: "2027-02-01", capacity: 5, isOpen: true });
    const nextId = await ctx.db.insert("cohorts", { programmeId, name: "C2", startDate: "2027-03-01", endDate: "2027-06-01", capacity: 5, isOpen: true });
    return { student, programmeId, cohortId, nextId };
  });
  return { t, ...ids, a: t.withIdentity({ tokenIdentifier: "test|a" }), admin: t.withIdentity({ tokenIdentifier: "test|admin" }) };
}

const enrolmentOf = (t: Awaited<ReturnType<typeof setup>>["t"], cohortId: string) =>
  t.run(async (ctx) => (await ctx.db.query("enrolments").collect()).find((e) => e.cohortId === cohortId));

describe("admission decisions", () => {
  it("declining a provisional admission ends the place, voids the letter, tells the applicant, and allows reapplying", async () => {
    const { t, a, admin, cohortId } = await setup();
    await a.mutation(api.academics.admission.submit, { cohortId, ...form });
    const [item] = await admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    const applicationId = item!.app._id;
    await admin.mutation(api.academics.admission.approve, { applicationId });
    await admin.mutation(api.academics.admission.decline, { applicationId, reason: "Interview did not go ahead" });

    expect((await enrolmentOf(t, cohortId))?.status).toBe("withdrawn");
    const letter = await t.run(async (ctx) => (await ctx.db.query("admissionLetters").collect())[0]!);
    expect(await a.query(api.academics.admission.verifyLetter, { code: letter.code })).toMatchObject({ revoked: true });
    const note = await t.run(async (ctx) => (await ctx.db.query("notifications").collect()).find((n) => n.title.includes("not confirmed")));
    expect(note?.body).toContain("Interview did not go ahead");
    expect(note?.body).toContain("reapply");
    expect(await a.query(api.academics.enrolment.myEnrolments, {})).toHaveLength(0);

    // Reapplying sends the form back to admins, marked as a reapplication.
    await a.mutation(api.academics.admission.submit, { cohortId, ...form, otherInfo: "Ready now" });
    const [back] = await admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    expect(back!.app).toMatchObject({ status: "submitted", reapplications: 1 });
    // Approving again brings the place and the letter back.
    await admin.mutation(api.academics.admission.approve, { applicationId });
    expect((await enrolmentOf(t, cohortId))?.status).toBe("active");
    expect(await a.query(api.academics.admission.verifyLetter, { code: letter.code })).toMatchObject({ revoked: false });
  });

  it("staff can withdraw a final admission with a reason the student sees", async () => {
    const { t, a, admin, cohortId } = await setup();
    await a.mutation(api.academics.admission.submit, { cohortId, ...form });
    const [item] = await admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    const applicationId = item!.app._id;
    await expect(admin.mutation(api.academics.admission.withdraw, { applicationId, reason: "x" })).rejects.toThrow(/provisional or final/);
    await admin.mutation(api.academics.admission.approve, { applicationId });
    await admin.mutation(api.academics.admission.admitFinal, { applicationId });
    await expect(admin.mutation(api.academics.admission.decline, { applicationId })).rejects.toThrow(/Withdraw/);
    await expect(a.mutation(api.academics.admission.withdraw, { applicationId, reason: "x" })).rejects.toThrow();
    await expect(admin.mutation(api.academics.admission.withdraw, { applicationId, reason: "  " })).rejects.toThrow(/reason/);
    await admin.mutation(api.academics.admission.withdraw, { applicationId, reason: "Did not attend for six weeks" });

    expect((await enrolmentOf(t, cohortId))?.status).toBe("withdrawn");
    expect(await a.query(api.academics.admission.prefill, { cohortId })).toMatchObject({ status: "withdrawn", withdrawReason: "Did not attend for six weeks" });
    expect(await admin.query(api.academics.admission.listByStatus, { status: "withdrawn" })).toHaveLength(1);
    const note = await t.run(async (ctx) => (await ctx.db.query("notifications").collect()).find((n) => n.title === "Your admission has been withdrawn"));
    expect(note?.body).toContain("Did not attend for six weeks");
  });

  it("a decision reaches the student even if they turned review notifications off", async () => {
    const { t, a, admin, cohortId, student } = await setup();
    await t.run((ctx) => ctx.db.insert("notificationPrefs", { userId: student, reviews: false, messages: true, email: false }));
    await a.mutation(api.academics.admission.submit, { cohortId, ...form });
    const [item] = await admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    await admin.mutation(api.academics.admission.decline, { applicationId: item!.app._id });
    const notes = await t.run(async (ctx) => (await ctx.db.query("notifications").collect()).filter((n) => n.userId === student));
    expect(notes).toHaveLength(1);
  });
});

describe("repeating the classes", () => {
  it("a student who failed an exam can ask to repeat with a later intake and gets fresh attempts", async () => {
    const { t, a, admin, cohortId, nextId, programmeId, student } = await setup();
    await a.mutation(api.academics.admission.submit, { cohortId, ...form });
    const [item] = await admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    await admin.mutation(api.academics.admission.approve, { applicationId: item!.app._id });

    // Nothing to offer before an exam is failed.
    expect(await a.query(api.academics.repeat.myOptions, {})).toEqual([]);
    const examId = await t.run(async (ctx) => {
      const courseId = await ctx.db.insert("courses", { programmeId, level: 100, order: 1, title: "Awaken", description: "", outcome: "", source: "" });
      const examId = await ctx.db.insert("exams", { courseId, title: "Final", instructions: "", durationMin: 0, passMark: 80, maxAttempts: 1, shuffleQuestions: false, shuffleOptions: false, published: true, questionIds: [] });
      await ctx.db.insert("examAttempts", { examId, userId: student, startedAt: "2027-01-01T00:00:00Z", seed: 1, answers: {}, status: "graded", marks: {}, score: 55, passed: false });
      return examId;
    });

    const [opt] = await a.query(api.academics.repeat.myOptions, {});
    expect(opt!.failed[0]).toMatchObject({ title: "Final", best: 55 });
    expect(opt!.cohorts.map((c) => c.name)).toEqual(["C2"]);
    await a.mutation(api.academics.repeat.apply, { enrolmentId: opt!.enrolmentId, cohortId: nextId });
    expect((await a.query(api.academics.repeat.myOptions, {}))[0]!.request?.status).toBe("submitted");

    const [req] = await admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    expect(req!.app.repeatOf).toBe(opt!.enrolmentId);
    await admin.mutation(api.academics.admission.approve, { applicationId: req!.app._id });

    expect((await enrolmentOf(t, cohortId))?.status).toBe("withdrawn");
    expect((await enrolmentOf(t, nextId))?.status).toBe("active");
    expect(await t.run((ctx) => ctx.db.query("admissionLetters").collect())).toHaveLength(1); // No new letter for a repeat.
    const exams = await a.query(api.exams.attempts.available, {});
    expect(exams.find((e) => e._id === examId)?.maxAttempts).toBe(2);
    const attemptId = await a.mutation(api.exams.attempts.start, { examId });
    expect(attemptId).toBeTruthy();
  });
});

describe("repeating a paid programme", () => {
  async function paidSetup(repeatPays: boolean) {
    const s = await setup();
    await s.t.run(async (ctx) => {
      await ctx.db.patch("programmes", s.programmeId, {
        pricing: { accessType: "paid", priceNgn: 5_000_000, paymentTiming: "afterApproval", paymentDeadlineDays: 7, instalments: [{ dueAfterDays: 7, graceDays: 3 }], durationWeeks: 8, ...(repeatPays ? { repeatPays: true } : {}) },
      });
    });
    await s.a.mutation(api.academics.admission.submit, { cohortId: s.cohortId, ...form });
    const [item] = await s.admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    await s.admin.mutation(api.academics.admission.approve, { applicationId: item!.app._id });
    // The first intake was paid for.
    await s.t.run(async (ctx) => {
      const e = (await ctx.db.query("enrolments").collect())[0]!;
      await ctx.db.patch("enrolments", e._id, { accessStatus: "active", source: "paid", paymentDueAt: undefined });
      const courseId = await ctx.db.insert("courses", { programmeId: s.programmeId, level: 100, order: 1, title: "Awaken", description: "", outcome: "", source: "" });
      const examId = await ctx.db.insert("exams", { courseId, title: "Final", instructions: "", durationMin: 0, passMark: 80, maxAttempts: 1, shuffleQuestions: false, shuffleOptions: false, published: true, questionIds: [] });
      await ctx.db.insert("examAttempts", { examId, userId: s.student, startedAt: "2027-01-01T00:00:00Z", seed: 1, answers: {}, status: "graded", marks: {}, score: 40, passed: false });
    });
    const [opt] = await s.a.query(api.academics.repeat.myOptions, {});
    await s.a.mutation(api.academics.repeat.apply, { enrolmentId: opt!.enrolmentId, cohortId: s.nextId });
    const [req] = await s.admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    await s.admin.mutation(api.academics.admission.approve, { applicationId: req!.app._id });
    return { ...s, opt: opt! };
  }

  it("repeats free by default when the first intake was paid", async () => {
    const { t, nextId, opt } = await paidSetup(false);
    expect(opt.repeatFee).toBe("free");
    const fresh = await t.run(async (ctx) => (await ctx.db.query("enrolments").collect()).find((e) => e.cohortId === nextId));
    expect(fresh).toMatchObject({ status: "active", accessStatus: "active", source: "paid" });
  });

  it("asks for the fee again when the programme says repeaters pay", async () => {
    const { t, nextId, opt } = await paidSetup(true);
    expect(opt.repeatFee).toBe("pay");
    const fresh = await t.run(async (ctx) => (await ctx.db.query("enrolments").collect()).find((e) => e.cohortId === nextId));
    expect(fresh?.accessStatus).toBe("pendingPayment");
  });
});
