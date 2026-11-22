import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import schema from "../schema.ts";
import { api, internal } from "../_generated/api.js";
import { modules } from "../test.setup.ts";
import { DEFAULT_PRICING, type Pricing } from "../lib/pricing.ts";

const FEE = 2_000_000; // ₦20,000 in kobo

type PaystackAnswer = { status: string; reference: string; amount: number; currency: string };
let answer: PaystackAnswer | null = null;

beforeEach(() => {
  vi.stubEnv("PAYSTACK_SECRET_KEY", "sk_test_x");
  answer = null;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: RequestInit) => {
      if (url.endsWith("/transaction/initialize")) {
        return new Response(JSON.stringify({ status: true, data: { authorization_url: "https://checkout.paystack.com/abc" } }));
      }
      if (url.includes("/transaction/verify/")) {
        return answer ? new Response(JSON.stringify({ status: true, data: { ...answer, paid_at: "2027-01-01T10:00:00Z", channel: "card" } })) : new Response(JSON.stringify({ status: false }), { status: 404 });
      }
      throw new Error(`unexpected fetch ${url} ${init?.method ?? ""}`);
    }),
  );
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

async function setup(pricing: Partial<Pricing> = {}) {
  const t = convexTest(schema, modules);
  const ids = await t.run(async (ctx) => {
    const studentId = await ctx.db.insert("users", { tokenIdentifier: "test|s", role: "student", email: "s@example.com" });
    const programmeId = await ctx.db.insert("programmes", {
      title: "P",
      description: "D",
      isPublished: true,
      pricing: { ...DEFAULT_PRICING, accessType: "paid", priceNgn: FEE, ...pricing },
    });
    const cohortId = await ctx.db.insert("cohorts", { programmeId, name: "C1", startDate: "2027-01-15", endDate: "2027-04-15", capacity: 5, isOpen: true });
    const user = await ctx.db.get("users", studentId);
    const cohort = await ctx.db.get("cohorts", cohortId);
    const { enrolInCohort } = await import("../academics/admission.ts");
    const enrolmentId = await enrolInCohort(ctx, user!, cohort!);
    return { studentId, programmeId, cohortId, enrolmentId };
  });
  const student = t.withIdentity({ tokenIdentifier: "test|s" });
  const enrolment = () => t.run(async (ctx) => await ctx.db.get("enrolments", ids.enrolmentId));
  const payment = (reference: string) => t.run(async (ctx) => await ctx.db.query("payments").withIndex("by_reference", (q) => q.eq("reference", reference)).unique());
  return { t, ids, student, enrolment, payment };
}

describe("Paystack checkout", () => {
  it("charges the database price, opens access once, and ignores repeats", async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    const { t, ids, student, enrolment, payment } = await setup();
    const { reference, authorizationUrl } = await student.action(api.payments.checkout.start, { cohortId: ids.cohortId, currency: "NGN", parts: 1 });
    expect(authorizationUrl).toContain("paystack");
    expect((await payment(reference))?.amount).toBe(FEE);
    expect((await enrolment())?.accessStatus).toBe("pendingPayment");

    answer = { status: "success", reference, amount: FEE, currency: "NGN" };
    expect((await student.action(api.payments.checkout.confirm, { reference })).result).toBe("success");
    expect((await enrolment())?.accessStatus).toBe("active");

    // Callback refreshed and the webhook arriving later: still one success, nothing changes.
    expect((await student.action(api.payments.checkout.confirm, { reference })).result).toBe("success");
    await t.action(internal.payments.checkout.handleWebhookCharge, { reference });
    const rows = await t.run(async (ctx) => await ctx.db.query("payments").withIndex("by_user", (q) => q.eq("userId", ids.studentId)).take(10));
    expect(rows.filter((p) => p.status === "success")).toHaveLength(1);
    vi.useRealTimers();
  });

  it("holds a short payment for review and keeps lessons closed", async () => {
    const { ids, student, enrolment, payment } = await setup();
    const { reference } = await student.action(api.payments.checkout.start, { cohortId: ids.cohortId, currency: "NGN", parts: 1 });
    answer = { status: "success", reference, amount: 100, currency: "NGN" };
    expect((await student.action(api.payments.checkout.confirm, { reference })).result).toBe("review");
    expect((await payment(reference))?.needsReview).toBe(true);
    expect((await enrolment())?.accessStatus).toBe("pendingPayment");
  });

  it("does not open access just because the return page loaded", async () => {
    const { ids, student, enrolment } = await setup();
    const { reference } = await student.action(api.payments.checkout.start, { cohortId: ids.cohortId, currency: "NGN", parts: 1 });
    answer = { status: "abandoned", reference, amount: FEE, currency: "NGN" };
    expect((await student.action(api.payments.checkout.confirm, { reference })).result).toBe("pending");
    expect((await enrolment())?.accessStatus).toBe("pendingPayment");
  });

  it("splits the fee into parts and opens fully after the last part", async () => {
    const { ids, student, enrolment } = await setup({ instalments: [{ dueAfterDays: 7, graceDays: 3 }, { dueAfterDays: 37, graceDays: 3 }] });
    const first = await student.action(api.payments.checkout.start, { cohortId: ids.cohortId, currency: "NGN", parts: 2 });
    answer = { status: "success", reference: first.reference, amount: FEE / 2, currency: "NGN" };
    await student.action(api.payments.checkout.confirm, { reference: first.reference });
    expect(await enrolment()).toMatchObject({ accessStatus: "partiallyPaid", partsPaid: 1, feeParts: 2, feeTotal: FEE });

    const opts = await student.query(api.payments.student.payOptions, { cohortId: ids.cohortId, currency: "NGN", parts: 1 });
    expect(opts.ok && opts.amount).toBe(FEE / 2);

    const second = await student.action(api.payments.checkout.start, { cohortId: ids.cohortId, currency: "NGN", parts: 1 });
    answer = { status: "success", reference: second.reference, amount: FEE / 2, currency: "NGN" };
    await student.action(api.payments.checkout.confirm, { reference: second.reference });
    expect((await enrolment())?.accessStatus).toBe("active");
    await expect(student.action(api.payments.checkout.start, { cohortId: ids.cohortId, currency: "NGN", parts: 1 })).rejects.toThrow(/already/);
  });

  it("applies a coupon on the server and counts its use", async () => {
    const { t, ids, student, payment } = await setup();
    await t.run(async (ctx) => {
      await ctx.db.insert("coupons", { code: "HALF", kind: "percent", value: 50, uses: 0, programmeIds: [], active: true, createdAt: "2026-01-01T00:00:00Z" });
    });
    const { reference } = await student.action(api.payments.checkout.start, { cohortId: ids.cohortId, currency: "NGN", parts: 1, couponCode: "half" });
    expect((await payment(reference))?.amount).toBe(FEE / 2);
    answer = { status: "success", reference, amount: FEE / 2, currency: "NGN" };
    await student.action(api.payments.checkout.confirm, { reference });
    const coupon = await t.run(async (ctx) => await ctx.db.query("coupons").withIndex("by_code", (q) => q.eq("code", "HALF")).unique());
    expect(coupon?.uses).toBe(1);
  });

  it("closes a payment nobody finished after 24 hours", async () => {
    const { t, ids, student, payment } = await setup();
    const { reference } = await student.action(api.payments.checkout.start, { cohortId: ids.cohortId, currency: "NGN", parts: 1 });
    await t.run(async (ctx) => {
      const p = await ctx.db.query("payments").withIndex("by_reference", (q) => q.eq("reference", reference)).unique();
      await ctx.db.patch("payments", p!._id, { createdAt: new Date(Date.now() - 25 * 3_600_000).toISOString() });
    });
    await t.action(internal.payments.checkout.checkPending, {});
    expect((await payment(reference))?.status).toBe("abandoned");
  });

  it("rejects a webhook with a wrong signature and accepts a signed one", async () => {
    const { t } = await setup();
    const body = JSON.stringify({ event: "charge.success", data: { reference: "SOP-1-AAAAAA" } });
    const bad = await t.fetch("/paystack/webhook", { method: "POST", body, headers: { "x-paystack-signature": "bad" } });
    expect(bad.status).toBe(401);
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode("sk_test_x"), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
    const sig = Array.from(new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(body))), (b) => b.toString(16).padStart(2, "0")).join("");
    const good = await t.fetch("/paystack/webhook", { method: "POST", body, headers: { "x-paystack-signature": sig } });
    expect(good.status).toBe(200);
  });

  it("only lets a student check their own payment", async () => {
    const { t, ids, student } = await setup();
    const { reference } = await student.action(api.payments.checkout.start, { cohortId: ids.cohortId, currency: "NGN", parts: 1 });
    await t.run(async (ctx) => {
      await ctx.db.insert("users", { tokenIdentifier: "test|other", role: "student", email: "o@example.com" });
    });
    const other = t.withIdentity({ tokenIdentifier: "test|other" });
    expect((await other.action(api.payments.checkout.confirm, { reference })).result).toBe("unknown");
    expect(await other.query(api.payments.student.paymentStatus, { reference })).toBeNull();
  });
});
