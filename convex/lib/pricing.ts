import { v, type Infer } from "convex/values";

// Shared by the backend and the Staff portal so prices are worked out the same way everywhere.
// Money is always stored in the smallest unit: kobo for naira, cents for dollars.

export const accessTypeValidator = v.union(v.literal("free"), v.literal("pass"), v.literal("paid"), v.literal("payWhatYouCan"));
export type AccessType = Infer<typeof accessTypeValidator>;

export const paymentTimingValidator = v.union(v.literal("afterApproval"), v.literal("withApplication"));

// One part of the fee. Part 1 is usually due at the payment deadline.
export const instalmentPartValidator = v.object({ dueAfterDays: v.number(), graceDays: v.number() });

export const pricingValidator = v.object({
  accessType: accessTypeValidator,
  priceNgn: v.number(),
  priceUsd: v.optional(v.number()),
  // Pay what you can: the lowest amount a student may choose, in kobo.
  minimumAmountNgn: v.optional(v.number()),
  // Discount for Campus Pass members on a one-off paid programme.
  passDiscountPercent: v.optional(v.number()),
  paymentTiming: paymentTimingValidator,
  paymentDeadlineDays: v.number(),
  // 1 part = pay in full. Up to 3 parts.
  instalments: v.array(instalmentPartValidator),
  earlyBirdPriceNgn: v.optional(v.number()),
  // ISO timestamp; the early-bird price applies until then.
  earlyBirdEndsAt: v.optional(v.string()),
  durationWeeks: v.number(),
  // A student who did not pass and repeats the classes: false (default) repeats free once they
  // have paid; true means they pay the fee again for the new intake.
  repeatPays: v.optional(v.boolean()),
});
export type Pricing = Infer<typeof pricingValidator>;

export const accessStatusValidator = v.union(
  v.literal("active"),
  v.literal("pendingPayment"),
  v.literal("partiallyPaid"),
  v.literal("paused"),
  v.literal("expired"),
  v.literal("revoked"),
);
export type AccessStatus = Infer<typeof accessStatusValidator>;

export const accessSourceValidator = v.union(v.literal("free"), v.literal("paid"), v.literal("pass"), v.literal("scholarship"), v.literal("admin"));

export type Currency = "NGN" | "USD";

// 13 weeks is the default 3-month programme.
export const DEFAULT_DURATION_WEEKS = 13;

export const DEFAULT_PRICING: Pricing = {
  accessType: "free",
  priceNgn: 0,
  paymentTiming: "afterApproval",
  paymentDeadlineDays: 7,
  instalments: [{ dueAfterDays: 7, graceDays: 3 }],
  durationWeeks: DEFAULT_DURATION_WEEKS,
};

export const ACCESS_TYPE_LABELS: Record<AccessType, { label: string; hint: string }> = {
  free: { label: "Free", hint: "Lessons open once admission is approved." },
  pass: { label: "Campus Pass", hint: "Included for students with an active Campus Pass." },
  paid: { label: "Paid", hint: "A one-off fee, paid in full or in parts." },
  payWhatYouCan: { label: "Pay what you can", hint: "The student chooses an amount above your minimum." },
};

export const isChargeable = (t: AccessType | undefined) => t === "paid" || t === "payWhatYouCan";

export function formatMoney(amount: number, currency: Currency = "NGN"): string {
  const major = amount / 100;
  const symbol = currency === "NGN" ? "₦" : "$";
  return `${symbol}${major.toLocaleString("en-NG", { minimumFractionDigits: major % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
}

// "5,000" or "5000.50" -> 500000 (kobo). Returns null for anything that is not a plain amount.
export function parseMoney(input: string): number | null {
  const clean = input.replace(/[,\s₦$]/g, "");
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null;
  return Math.round(Number(clean) * 100);
}

export const earlyBirdActive = (p: Pricing, nowIso: string): boolean =>
  p.earlyBirdPriceNgn !== undefined && !!p.earlyBirdEndsAt && nowIso < p.earlyBirdEndsAt;

export type CouponLike = {
  code: string;
  kind: "percent" | "fixed";
  value: number;
  active: boolean;
  maxUses?: number;
  uses: number;
  expiresAt?: string;
  programmeIds: string[];
};

// Why a coupon cannot be used, or null when it can.
export function couponProblem(c: CouponLike, programmeId: string, nowIso: string): string | null {
  if (!c.active) return "This coupon is no longer active.";
  if (c.expiresAt && nowIso >= c.expiresAt) return "This coupon has expired.";
  if (c.maxUses !== undefined && c.uses >= c.maxUses) return "This coupon has been used up.";
  if (c.programmeIds.length > 0 && !c.programmeIds.includes(programmeId)) return "This coupon does not apply to this programme.";
  return null;
}

export type QuoteLine = { label: string; amount: number };
export type Quote = { currency: Currency; lines: QuoteLine[]; total: number };

type QuoteOptions = {
  nowIso: string;
  currency: Currency;
  coupon?: CouponLike | null;
  passMember?: boolean;
  // Pay what you can only: the amount the student picked, in the smallest unit.
  chosenAmount?: number;
};

// Works out what a student owes. Always run on the server from database values, never from the browser.
export function quote(p: Pricing, o: QuoteOptions): Quote {
  const lines: QuoteLine[] = [];
  const done = (total: number): Quote => ({ currency: o.currency, lines, total: Math.max(0, Math.round(total)) });
  if (p.accessType === "free" || p.accessType === "pass") return done(0);

  if (p.accessType === "payWhatYouCan") {
    const minimum = o.currency === "USD" ? (p.priceUsd ?? 0) : (p.minimumAmountNgn ?? 0);
    const chosen = o.chosenAmount ?? minimum;
    if (chosen < minimum) throw new Error(`The lowest amount is ${formatMoney(minimum, o.currency)}.`);
    lines.push({ label: "Your chosen amount", amount: chosen });
    return done(chosen);
  }

  let total: number;
  if (o.currency === "USD") {
    if (p.priceUsd === undefined) throw new Error("This programme has no dollar price.");
    total = p.priceUsd;
    lines.push({ label: "Programme fee", amount: total });
  } else if (earlyBirdActive(p, o.nowIso)) {
    total = p.earlyBirdPriceNgn ?? p.priceNgn;
    lines.push({ label: "Programme fee", amount: p.priceNgn }, { label: "Early-bird saving", amount: total - p.priceNgn });
  } else {
    total = p.priceNgn;
    lines.push({ label: "Programme fee", amount: total });
  }

  if (o.passMember && p.passDiscountPercent) {
    const off = Math.round((total * p.passDiscountPercent) / 100);
    lines.push({ label: `Campus Pass discount (${p.passDiscountPercent}%)`, amount: -off });
    total -= off;
  }

  if (o.coupon) {
    // Fixed coupons are in naira, so they only apply to naira prices.
    const off = o.coupon.kind === "percent" ? Math.round((total * o.coupon.value) / 100) : o.currency === "NGN" ? Math.min(o.coupon.value, total) : 0;
    if (off > 0) {
      lines.push({ label: `Coupon ${o.coupon.code}`, amount: -off });
      total -= off;
    }
  }
  return done(total);
}

// Splits a total into equal parts; any leftover kobo goes on the first part.
export function splitInstalments(total: number, parts: number): number[] {
  const n = Math.min(3, Math.max(1, Math.floor(parts)));
  const each = Math.floor(total / n);
  return Array.from({ length: n }, (_, i) => (i === 0 ? total - each * (n - 1) : each));
}

// Returns a reason the settings cannot be saved, or null when they are fine.
export function pricingProblem(p: Pricing): string | null {
  const whole = (n: number) => Number.isInteger(n) && n >= 0;
  if (!whole(p.priceNgn) || (p.priceUsd !== undefined && (!whole(p.priceUsd) || p.priceUsd === 0))) return "Prices must be positive amounts.";
  if (p.accessType === "paid" && p.priceNgn <= 0) return "Set a naira price for a paid programme.";
  if (p.accessType === "payWhatYouCan" && (p.minimumAmountNgn === undefined || !whole(p.minimumAmountNgn))) return "Set the lowest amount a student can pay.";
  if (p.passDiscountPercent !== undefined && (p.passDiscountPercent < 0 || p.passDiscountPercent > 100)) return "The Campus Pass discount must be between 0 and 100%.";
  if (!Number.isInteger(p.paymentDeadlineDays) || p.paymentDeadlineDays < 1 || p.paymentDeadlineDays > 90) return "The payment deadline must be 1 to 90 days.";
  if (p.instalments.length < 1 || p.instalments.length > 3) return "Choose 1, 2 or 3 payment parts.";
  if (p.instalments.length > 1 && p.accessType !== "paid") return "Instalments are only for paid programmes.";
  let last = -1;
  for (const part of p.instalments) {
    if (!Number.isInteger(part.dueAfterDays) || part.dueAfterDays <= last || part.dueAfterDays > 365) return "Each part must be due later than the one before it.";
    if (!Number.isInteger(part.graceDays) || part.graceDays < 0 || part.graceDays > 60) return "Grace days must be 0 to 60.";
    last = part.dueAfterDays;
  }
  if ((p.earlyBirdPriceNgn === undefined) !== (p.earlyBirdEndsAt === undefined)) return "Give the early-bird price and its end date together.";
  if (p.earlyBirdPriceNgn !== undefined && (!whole(p.earlyBirdPriceNgn) || p.earlyBirdPriceNgn >= p.priceNgn)) return "The early-bird price must be lower than the normal price.";
  if (!Number.isInteger(p.durationWeeks) || p.durationWeeks < 1 || p.durationWeeks > 104) return "The programme length must be 1 to 104 weeks.";
  return null;
}
