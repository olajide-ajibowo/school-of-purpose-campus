import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { AGREEMENTS } from "../lib/admission.ts";

const ALL = AGREEMENTS.map((a) => a.key);
const form = { fullName: "Grace Adeyemi", email: "grace@example.com", phone: "+234 801 234 5678", whatsapp: "+234 801 234 5678", country: "Nigeria", agreements: ALL };

async function setup(capacity = 5) {
  const t = convexTest(schema, modules);
  const cohortId = await t.run(async (ctx) => {
    await ctx.db.insert("users", { tokenIdentifier: "test|admin", role: "admin" });
    await ctx.db.insert("users", { tokenIdentifier: "test|a", role: "student", email: "a@example.com", name: "Ada" });
    await ctx.db.insert("users", { tokenIdentifier: "test|b", role: "student" });
    const programmeId = await ctx.db.insert("programmes", { title: "P", description: "D", isPublished: true });
    return await ctx.db.insert("cohorts", { programmeId, name: "C1", startDate: "2026-11-01", endDate: "2027-02-01", capacity, isOpen: true });
  });
  return { t, cohortId, a: t.withIdentity({ tokenIdentifier: "test|a" }), b: t.withIdentity({ tokenIdentifier: "test|b" }), admin: t.withIdentity({ tokenIdentifier: "test|admin" }) };
}

describe("admission form", () => {
  it("requires every agreement and valid contact numbers", async () => {
    const { a, cohortId } = await setup();
    await expect(a.mutation(api.academics.admission.submit, { cohortId, ...form, agreements: ALL.slice(0, 2) })).rejects.toThrow(/agreement/);
    await expect(a.mutation(api.academics.admission.submit, { cohortId, ...form, whatsapp: "12" })).rejects.toThrow(/WhatsApp/);
    await expect(a.mutation(api.academics.admission.submit, { cohortId, ...form, email: "nope" })).rejects.toThrow(/email/);
  });

  it("saves the form for admins without enrolling, and does not duplicate on resubmit", async () => {
    const { t, a, admin, cohortId } = await setup();
    const before = await a.query(api.academics.admission.prefill, { cohortId });
    expect(before?.known.email).toBe("a@example.com");
    expect(before?.known.phone).toBe("");
    await a.mutation(api.academics.admission.submit, { cohortId, ...form });
    await a.mutation(api.academics.admission.submit, { cohortId, ...form, otherInfo: "Updated" });
    const after = await a.query(api.academics.admission.prefill, { cohortId });
    expect(after).toMatchObject({ enrolled: false, submitted: true, status: "submitted", known: { phone: "+234 801 234 5678" } });
    const apps = await admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    expect(apps).toHaveLength(1);
    expect(apps[0]!.app.otherInfo).toBe("Updated");
    expect(await t.run((ctx) => ctx.db.query("enrolments").collect())).toHaveLength(0);
    const adminNotes = await t.run((ctx) => ctx.db.query("notifications").collect());
    expect(adminNotes.map((n) => n.title)).toContain("New admission form");
  });

  it("approval gives provisional admission with one provisional letter", async () => {
    const { t, a, admin, cohortId } = await setup();
    await a.mutation(api.academics.admission.submit, { cohortId, ...form });
    const [item] = await admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    await expect(a.mutation(api.academics.admission.approve, { applicationId: item!.app._id })).rejects.toThrow();
    await admin.mutation(api.academics.admission.approve, { applicationId: item!.app._id });
    await admin.mutation(api.academics.admission.approve, { applicationId: item!.app._id });
    const letters = await t.run((ctx) => ctx.db.query("admissionLetters").collect());
    expect(letters).toHaveLength(1);
    expect(letters[0]).toMatchObject({ kind: "provisional", fullName: "Grace Adeyemi", email: "grace@example.com" });
    expect(letters[0]!.code).toMatch(/^ADM-/);
    const view = await a.query(api.academics.admission.prefill, { cohortId });
    expect(view).toMatchObject({ enrolled: true, status: "approved" });
    expect(await a.query(api.academics.admission.verifyLetter, { code: letters[0]!.code })).toMatchObject({ fullName: "Grace Adeyemi", kind: "provisional" });
  });

  it("final admission only follows provisional admission and issues a separate final letter", async () => {
    const { t, a, admin, cohortId } = await setup();
    await a.mutation(api.academics.admission.submit, { cohortId, ...form });
    const [item] = await admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    const applicationId = item!.app._id;
    await expect(admin.mutation(api.academics.admission.admitFinal, { applicationId })).rejects.toThrow(/provisional/);
    await admin.mutation(api.academics.admission.approve, { applicationId });
    await expect(a.mutation(api.academics.admission.admitFinal, { applicationId })).rejects.toThrow();
    await admin.mutation(api.academics.admission.admitFinal, { applicationId });
    await admin.mutation(api.academics.admission.admitFinal, { applicationId });
    const letters = await t.run((ctx) => ctx.db.query("admissionLetters").collect());
    expect(letters.map((l) => l.kind).sort()).toEqual(["final", "provisional"]);
    const view = await a.query(api.academics.admission.prefill, { cohortId });
    expect(view).toMatchObject({ status: "admitted", enrolled: true });
    expect(view?.letters.final?.kind).toBe("final");
    await expect(admin.mutation(api.academics.admission.approve, { applicationId })).rejects.toThrow(/final/);
  });

  it("rejects a full cohort, and keeps forms private to admins", async () => {
    const { a, b, admin, cohortId } = await setup(1);
    await a.mutation(api.academics.admission.submit, { cohortId, ...form });
    const [item] = await admin.query(api.academics.admission.listByStatus, { status: "submitted" });
    await admin.mutation(api.academics.admission.approve, { applicationId: item!.app._id });
    await expect(b.mutation(api.academics.admission.submit, { cohortId, ...form })).rejects.toThrow(/full/);
    await expect(b.query(api.academics.admission.listForCohort, { cohortId })).rejects.toThrow();
  });
});

describe("under-18 applicants", () => {
  it("needs a parent or guardian's details and consent", async () => {
    const { t, cohortId, a } = await setup();
    await expect(a.mutation(api.academics.admission.submit, { cohortId, ...form, isAdult: false })).rejects.toThrow(/guardian/);
    await expect(a.mutation(api.academics.admission.submit, { cohortId, ...form, isAdult: false, guardianName: "Ada Okafor", guardianPhone: "+234 802 000 0000" })).rejects.toThrow(/consent/);
    await a.mutation(api.academics.admission.submit, { cohortId, ...form, isAdult: false, guardianName: "Ada Okafor", guardianPhone: "+234 802 000 0000", guardianConsent: true });
    const app = await t.run(async (ctx) => (await ctx.db.query("admissionApplications").collect())[0]);
    expect(app?.isAdult).toBe(false);
    expect(app?.guardian).toMatchObject({ name: "Ada Okafor", phone: "+234 802 000 0000" });
  });
});

describe("student handbook", () => {
  it("opens only after final admission", async () => {
    const { t, a, admin, cohortId } = await setup();
    const storageId = await t.run(async (ctx) => ctx.storage.store(new Blob(["%PDF-1.4"], { type: "application/pdf" })));
    await admin.mutation(api.handbook.save, { storageId, fileName: "Handbook.pdf", tellStudents: true });
    expect((await a.query(api.handbook.mine, {}))?.status).toBe("locked");
    await a.mutation(api.academics.admission.submit, { cohortId, ...form });
    await t.run(async (ctx) => {
      const app = (await ctx.db.query("admissionApplications").collect())[0]!;
      await ctx.db.patch("admissionApplications", app._id, { status: "admitted" });
    });
    expect((await a.query(api.handbook.mine, {}))?.status).toBe("ready");
    expect((await admin.query(api.handbook.mine, {}))?.status).toBe("ready");
  });
});
