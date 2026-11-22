import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { DEFAULT_PRICING } from "../lib/pricing.ts";

async function setup(accessType: "free" | "paid") {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const adminId = await ctx.db.insert("users", { tokenIdentifier: "test|admin", role: "admin" });
    const studentId = await ctx.db.insert("users", { tokenIdentifier: "test|s", role: "student" });
    const pricing = accessType === "paid" ? { ...DEFAULT_PRICING, accessType, priceNgn: 2_000_000 } : DEFAULT_PRICING;
    const programmeId = await ctx.db.insert("programmes", { title: "P", description: "D", isPublished: true, pricing });
    const courseId = await ctx.db.insert("courses", { programmeId, level: 100, order: 1, title: "C", description: "", outcome: "", source: "" });
    const previewId = await ctx.db.insert("lessons", { courseId, order: 1, title: "Intro", kind: "reading", body: "Welcome text", isPreview: true });
    const paidId = await ctx.db.insert("lessons", { courseId, order: 2, title: "Deep", kind: "reading", body: "Paid text" });
    const cohortId = await ctx.db.insert("cohorts", { programmeId, name: "C1", startDate: "2026-11-01", endDate: "2027-02-01", capacity: 5, isOpen: true });
    return { adminId, studentId, courseId, previewId, paidId, cohortId };
  });
  const student = t.withIdentity({ tokenIdentifier: "test|s" });
  const admin = t.withIdentity({ tokenIdentifier: "test|admin" });
  const enrol = () =>
    t.run(async (ctx) => {
      const user = await ctx.db.get("users", ids.studentId);
      const cohort = await ctx.db.get("cohorts", ids.cohortId);
      const { enrolInCohort } = await import("./admission.ts");
      return await enrolInCohort(ctx, user!, cohort!);
    });
  return { t, ids, student, admin, enrol };
}

describe("lesson access", () => {
  it("opens a free programme straight after admission", async () => {
    const { ids, student, enrol } = await setup("free");
    await enrol();
    const view = await student.query(api.academics.catalog.getCourse, { courseId: ids.courseId });
    expect(view && !view.locked && view.lessons.find((l) => l._id === ids.paidId)?.body).toBe("Paid text");
  });

  it("keeps paid lessons closed on the server until access is granted, but opens previews", async () => {
    const { ids, student, admin, enrol } = await setup("paid");
    const enrolmentId = await enrol();

    const before = await student.query(api.academics.catalog.getCourse, { courseId: ids.courseId });
    if (!before || before.locked) throw new Error("expected the outline with a preview");
    expect(before.lessons.find((l) => l._id === ids.previewId)?.body).toBe("Welcome text");
    expect(before.lessons.find((l) => l._id === ids.paidId)?.body).toBe("");
    expect(before.paywalledLessonIds).toContain(ids.paidId);
    expect(before.lockReason).toMatch(/payment/);
    await expect(student.mutation(api.academics.catalog.markLessonComplete, { lessonId: ids.paidId })).rejects.toThrow(/not open/);
    await student.mutation(api.academics.catalog.markLessonComplete, { lessonId: ids.previewId });

    await expect(student.mutation(api.academics.pricing.grantAccess, { enrolmentId, source: "scholarship", reason: "Church sponsored" })).rejects.toThrow(/Admin/);
    await admin.mutation(api.academics.pricing.grantAccess, { enrolmentId, source: "scholarship", reason: "Church sponsored" });
    const after = await student.query(api.academics.catalog.getCourse, { courseId: ids.courseId });
    expect(after && !after.locked && after.lessons.find((l) => l._id === ids.paidId)?.body).toBe("Paid text");

    await admin.mutation(api.academics.pricing.revokeAccess, { enrolmentId, reason: "Refunded" });
    const revoked = await student.query(api.academics.catalog.getCourse, { courseId: ids.courseId });
    expect(revoked && !revoked.locked && revoked.lessons.find((l) => l._id === ids.paidId)?.body).toBe("");
  });
});
