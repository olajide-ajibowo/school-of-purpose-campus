import { convexTest } from "convex-test";
import { describe, expect, it } from "vitest";
import schema from "../schema.ts";
import { api } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { DEFAULT_PLAN_SETTINGS, planSettingsProblem } from "../lib/planSettings.ts";

async function setup() {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const adminId = await ctx.db.insert("users", { tokenIdentifier: "test|a", role: "admin", email: "a@example.com" });
    const studentId = await ctx.db.insert("users", { tokenIdentifier: "test|s", role: "student", email: "s@example.com" });
    const programmeId = await ctx.db.insert("programmes", { title: "P", description: "D", isPublished: true });
    const cohortId = await ctx.db.insert("cohorts", { programmeId, name: "C1", startDate: "2027-01-15", endDate: "2027-04-15", capacity: 5, isOpen: true });
    const enrolmentId = await ctx.db.insert("enrolments", { userId: studentId, cohortId, programmeId, status: "active", accessStatus: "active", source: "paid" });
    const now = new Date().toISOString();
    const paymentId = await ctx.db.insert("payments", {
      userId: studentId, offeringType: "programme", programmeId, cohortId, enrolmentId, provider: "paystack",
      reference: "SOP-1-ABCDEF", amount: 2_000_000, currency: "NGN", status: "success", kind: "oneOff", paidAt: now, createdAt: now,
    });
    return { adminId, studentId, enrolmentId, paymentId, programmeId };
  });
  return { t, ids, admin: t.withIdentity({ tokenIdentifier: "test|a" }), student: t.withIdentity({ tokenIdentifier: "test|s" }) };
}

describe("payments dashboard", () => {
  it("records a refund, removes access, keeps a record, and drops it from the totals", async () => {
    const { t, ids, admin } = await setup();
    expect((await admin.query(api.payments.admin.summary, {})).month.NGN).toBe(2_000_000);
    await admin.mutation(api.payments.admin.recordRefund, { paymentId: ids.paymentId, note: "Withdrew in week 1" });
    const after = await t.run(async (ctx) => ({
      payment: await ctx.db.get("payments", ids.paymentId),
      enrolment: await ctx.db.get("enrolments", ids.enrolmentId),
      grants: await ctx.db.query("accessGrants").withIndex("by_enrolment", (q) => q.eq("enrolmentId", ids.enrolmentId)).take(5),
    }));
    expect(after.payment?.status).toBe("refunded");
    expect(after.enrolment?.accessStatus).toBe("revoked");
    expect(after.grants).toHaveLength(1);
    expect((await admin.query(api.payments.admin.summary, {})).month.NGN).toBe(0);
    // A second refund of the same payment is refused.
    await expect(admin.mutation(api.payments.admin.recordRefund, { paymentId: ids.paymentId, note: "again" })).rejects.toThrow(/Only a paid/);
  });

  it("does not let a student refund or see the dashboard", async () => {
    const { ids, student } = await setup();
    await expect(student.mutation(api.payments.admin.recordRefund, { paymentId: ids.paymentId, note: "please" })).rejects.toThrow(/Admin/);
    await expect(student.query(api.payments.admin.recent, {})).rejects.toThrow(/Admin/);
  });

  it("filters by provider and programme", async () => {
    const { ids, admin } = await setup();
    expect((await admin.query(api.payments.admin.recent, { provider: "paystack", programmeId: ids.programmeId })).rows).toHaveLength(1);
    expect((await admin.query(api.payments.admin.recent, { provider: "offline" })).rows).toHaveLength(0);
  });
});

describe("Campus Pass settings", () => {
  it("accepts the defaults and rejects prices out of order", () => {
    expect(planSettingsProblem(DEFAULT_PLAN_SETTINGS)).toBeNull();
    expect(planSettingsProblem({ ...DEFAULT_PLAN_SETTINGS, termNgn: 100_000 })).toMatch(/Term/);
    expect(planSettingsProblem({ ...DEFAULT_PLAN_SETTINGS, graceDays: 1.5 })).toMatch(/Grace/);
  });

  it("saves for admins only and shows the public prices", async () => {
    const { admin, student } = await setup();
    await expect(student.mutation(api.payments.plans.savePlanSettings, DEFAULT_PLAN_SETTINGS)).rejects.toThrow(/Admin/);
    await admin.mutation(api.payments.plans.savePlanSettings, { ...DEFAULT_PLAN_SETTINGS, monthlyNgn: 600_000 });
    const plans = await student.query(api.payments.plans.publicPlans, {});
    expect(plans.monthlyNgn).toBe(600_000);
    expect(plans.foundingPlacesLeft).toBe(200);
  });
});
