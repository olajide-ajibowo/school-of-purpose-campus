import { describe, expect, it } from "vitest";
import { DEFAULT_PRICING, couponProblem, parseMoney, pricingProblem, quote, splitInstalments, type CouponLike, type Pricing } from "./pricing.ts";

const PAID: Pricing = { ...DEFAULT_PRICING, accessType: "paid", priceNgn: 2_000_000, priceUsd: 2000, passDiscountPercent: 10 };
const NOW = "2026-11-01T12:00:00.000Z";
const coupon = (c: Partial<CouponLike>): CouponLike => ({ code: "SAVE", kind: "percent", value: 20, active: true, uses: 0, programmeIds: [], ...c });

describe("pricing quote", () => {
  it("charges nothing for free and Campus Pass programmes", () => {
    expect(quote(DEFAULT_PRICING, { nowIso: NOW, currency: "NGN" }).total).toBe(0);
    expect(quote({ ...DEFAULT_PRICING, accessType: "pass" }, { nowIso: NOW, currency: "NGN" }).total).toBe(0);
  });

  it("applies early bird, then the Pass discount, then the coupon", () => {
    const p = { ...PAID, earlyBirdPriceNgn: 1_500_000, earlyBirdEndsAt: "2026-12-01T00:00:00.000Z" };
    expect(quote(p, { nowIso: NOW, currency: "NGN" }).total).toBe(1_500_000);
    // 15,000 - 10% = 13,500, then 20% off = 10,800
    expect(quote(p, { nowIso: NOW, currency: "NGN", passMember: true, coupon: coupon({}) }).total).toBe(1_080_000);
    // After the early-bird date the normal price returns.
    expect(quote(p, { nowIso: "2026-12-02T00:00:00.000Z", currency: "NGN" }).total).toBe(2_000_000);
  });

  it("never goes below zero and keeps fixed coupons to naira", () => {
    expect(quote(PAID, { nowIso: NOW, currency: "NGN", coupon: coupon({ kind: "fixed", value: 9_999_999 }) }).total).toBe(0);
    expect(quote(PAID, { nowIso: NOW, currency: "USD", coupon: coupon({ kind: "fixed", value: 500 }) }).total).toBe(2000);
  });

  it("enforces the pay-what-you-can minimum", () => {
    const p: Pricing = { ...DEFAULT_PRICING, accessType: "payWhatYouCan", minimumAmountNgn: 100_000 };
    expect(quote(p, { nowIso: NOW, currency: "NGN", chosenAmount: 250_000 }).total).toBe(250_000);
    expect(() => quote(p, { nowIso: NOW, currency: "NGN", chosenAmount: 50_000 })).toThrow(/lowest amount/);
  });
});

describe("coupons, instalments and settings", () => {
  it("explains why a coupon cannot be used", () => {
    expect(couponProblem(coupon({}), "p1", NOW)).toBeNull();
    expect(couponProblem(coupon({ active: false }), "p1", NOW)).toMatch(/no longer active/);
    expect(couponProblem(coupon({ expiresAt: "2026-10-01T00:00:00.000Z" }), "p1", NOW)).toMatch(/expired/);
    expect(couponProblem(coupon({ maxUses: 2, uses: 2 }), "p1", NOW)).toMatch(/used up/);
    expect(couponProblem(coupon({ programmeIds: ["p2"] }), "p1", NOW)).toMatch(/does not apply/);
  });

  it("splits a fee into parts that add up exactly", () => {
    expect(splitInstalments(1_000_000, 3)).toEqual([333_334, 333_333, 333_333]);
    expect(splitInstalments(500, 1)).toEqual([500]);
  });

  it("rejects settings that would charge the wrong amount", () => {
    expect(pricingProblem(PAID)).toBeNull();
    expect(pricingProblem({ ...PAID, priceNgn: 0 })).toMatch(/naira price/);
    expect(pricingProblem({ ...PAID, earlyBirdPriceNgn: 3_000_000, earlyBirdEndsAt: NOW })).toMatch(/lower/);
    expect(pricingProblem({ ...PAID, instalments: [{ dueAfterDays: 30, graceDays: 3 }, { dueAfterDays: 10, graceDays: 3 }] })).toMatch(/later/);
    expect(pricingProblem({ ...DEFAULT_PRICING, accessType: "payWhatYouCan" })).toMatch(/lowest amount/);
  });

  it("reads typed amounts as kobo", () => {
    expect(parseMoney("5,000")).toBe(500_000);
    expect(parseMoney("₦13500.50")).toBe(1_350_050);
    expect(parseMoney("12abc")).toBeNull();
  });
});
