import { describe, expect, it } from "vitest";
import { accessAfterPart, chargeProblem, isReference, makeReference, pendingAction, safeReturnOrigin } from "./payments.ts";
import { toVerifiedCharge } from "./providers/paystack.ts";

const ok = { status: "success" as const, reference: "SOP-1-ABCDEF", amount: 2_000_000, currency: "NGN" };
const expected = { reference: "SOP-1-ABCDEF", amount: 2_000_000, currency: "NGN" as const };

describe("chargeProblem", () => {
  it("accepts an exact match", () => expect(chargeProblem(expected, ok)).toBeNull());
  it("rejects a smaller amount", () => expect(chargeProblem(expected, { ...ok, amount: 100 })).toMatch(/expected/));
  it("rejects another currency", () => expect(chargeProblem(expected, { ...ok, currency: "USD" })).toMatch(/USD/));
  it("rejects another reference", () => expect(chargeProblem(expected, { ...ok, reference: "SOP-2-X" })).toMatch(/reference/));
  it("rejects a failed charge", () => expect(chargeProblem(expected, { ...ok, status: "failed" })).toMatch(/failed/));
});

describe("references", () => {
  it("are SOP-<time>-<random> and pass the check", () => {
    const r = makeReference(1700000000000, () => 0);
    expect(r).toBe("SOP-1700000000000-AAAAAA");
    expect(isReference(r)).toBe(true);
  });
  it("refuse odd input", () => {
    expect(isReference("../../etc")).toBe(false);
    expect(isReference("sop-1-a")).toBe(false);
  });
});

describe("accessAfterPart", () => {
  const schedule = [{ dueAfterDays: 7, graceDays: 3 }, { dueAfterDays: 37, graceDays: 3 }, { dueAfterDays: 67, graceDays: 5 }];
  const base = Date.parse("2027-01-01T00:00:00Z");
  it("opens fully when every part is paid", () => {
    expect(accessAfterPart(1, 1, schedule, base).accessStatus).toBe("active");
    expect(accessAfterPart(3, 3, schedule, base)).toMatchObject({ accessStatus: "active", graceUntil: undefined });
  });
  it("is part-paid with the next part's due date and grace", () => {
    const a = accessAfterPart(1, 3, schedule, base);
    expect(a.accessStatus).toBe("partiallyPaid");
    expect(a.nextPartDueAt).toBe("2027-02-07T00:00:00.000Z");
    expect(a.graceUntil).toBe("2027-02-10T00:00:00.000Z");
  });
});

describe("pendingAction", () => {
  const now = Date.parse("2027-01-02T00:00:00Z");
  it("waits for 10 minutes", () => expect(pendingAction("2027-01-01T23:55:00Z", now)).toBe("wait"));
  it("verifies after 10 minutes", () => expect(pendingAction("2027-01-01T23:00:00Z", now)).toBe("verify"));
  it("may abandon after 24 hours", () => expect(pendingAction("2026-12-31T23:00:00Z", now)).toBe("verifyOrAbandon"));
});

describe("safeReturnOrigin", () => {
  const fb = "https://schoolofpurposeglobal.com";
  it("keeps the school's sites", () => {
    expect(safeReturnOrigin("https://www.schoolofpurposeglobal.com/x", fb)).toBe("https://www.schoolofpurposeglobal.com");
    expect(safeReturnOrigin("https://sop.onhercules.app", fb)).toBe(fb);
  });
  it("refuses other sites and plain http", () => {
    expect(safeReturnOrigin("https://evil.com", fb)).toBe(fb);
    expect(safeReturnOrigin("https://schoolofpurposeglobal.com.evil.com", fb)).toBe(fb);
    expect(safeReturnOrigin("http://sop.onhercules.app", fb)).toBe(fb);
    process.env.PAYMENT_RETURN_HOSTS = "test.example.org";
    expect(safeReturnOrigin("https://test.example.org", fb)).toBe("https://test.example.org");
    delete process.env.PAYMENT_RETURN_HOSTS;
    expect(safeReturnOrigin("not a url", fb)).toBe(fb);
  });
});

describe("toVerifiedCharge", () => {
  it("maps Paystack's answer and keeps only what we store", () => {
    const c = toVerifiedCharge({ status: "success", reference: "SOP-1-A", amount: 500000, currency: "NGN", paid_at: "2027-01-01T10:00:00Z", channel: "card", fees: 17500, authorization: { last4: "4081" } });
    expect(c).toEqual({ status: "success", reference: "SOP-1-A", amount: 500000, currency: "NGN", paidAt: "2027-01-01T10:00:00Z", channel: "card", last4: "4081", fees: 17500 });
  });
  it("treats unknown statuses as pending", () => expect(toVerifiedCharge({ status: "ongoing" }).status).toBe("pending"));
});
