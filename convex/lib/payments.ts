import type { Currency } from "./pricing.ts";

// Pure payment rules, shared by checkout, the webhook and the pending-payment check.

const DAY_MS = 86_400_000;
const REF_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

// SOP-<timestamp>-<random>: unique, readable on a bank statement, and safe in a URL.
export function makeReference(now = Date.now(), random: () => number = Math.random): string {
  let tail = "";
  for (let i = 0; i < 6; i++) tail += REF_CHARS[Math.floor(random() * REF_CHARS.length)];
  return `SOP-${now}-${tail}`;
}

export const isReference = (s: string) => /^SOP-[A-Z0-9-]{4,60}$/.test(s);

// What a provider told us about a transaction, in our own words.
export type VerifiedCharge = {
  status: "success" | "failed" | "abandoned" | "pending";
  reference: string;
  amount: number;
  currency: string;
  paidAt?: string;
  channel?: string;
  last4?: string;
  fees?: number;
};

type Expected = { reference: string; amount: number; currency: Currency };

// Access only opens when status, amount, currency and reference all match what we asked for.
export function chargeProblem(expected: Expected, got: VerifiedCharge): string | null {
  if (got.status !== "success") return `The payment is ${got.status}.`;
  if (got.reference !== expected.reference) return "The reference does not match.";
  if (got.currency.toUpperCase() !== expected.currency) return `Paid in ${got.currency}, expected ${expected.currency}.`;
  if (got.amount !== expected.amount) return `Paid ${got.amount}, expected ${expected.amount} (smallest unit).`;
  return null;
}

export type InstalmentPart = { dueAfterDays: number; graceDays: number };

export type AccessAfterPayment = {
  accessStatus: "active" | "partiallyPaid";
  partsPaid: number;
  nextPartDueAt: string | undefined;
  graceUntil: string | undefined;
  paymentDueAt: undefined;
};

// After part `paid` of `parts` is paid: fully open, or part-paid until the next part's grace runs out.
// Due dates count from when the place was reserved (`baseMs`).
export function accessAfterPart(paid: number, parts: number, schedule: InstalmentPart[], baseMs: number): AccessAfterPayment {
  if (paid >= parts) return { accessStatus: "active", partsPaid: parts, nextPartDueAt: undefined, graceUntil: undefined, paymentDueAt: undefined };
  const next = schedule[paid] ?? schedule[schedule.length - 1] ?? { dueAfterDays: 30, graceDays: 3 };
  const dueMs = baseMs + next.dueAfterDays * DAY_MS;
  return {
    accessStatus: "partiallyPaid",
    partsPaid: paid,
    nextPartDueAt: new Date(dueMs).toISOString(),
    graceUntil: new Date(dueMs + next.graceDays * DAY_MS).toISOString(),
    paymentDueAt: undefined,
  };
}

const PENDING_CHECK_AFTER_MS = 10 * 60_000;
const ABANDON_AFTER_MS = DAY_MS;

// What the 15-minute job should do with a payment that is still pending.
export function pendingAction(createdAtIso: string, now = Date.now()): "wait" | "verify" | "verifyOrAbandon" {
  const age = now - Date.parse(createdAtIso);
  if (age < PENDING_CHECK_AFTER_MS) return "wait";
  return age >= ABANDON_AFTER_MS ? "verifyOrAbandon" : "verify";
}

// The live site plus any test addresses listed in PAYMENT_RETURN_HOSTS (comma-separated).
function extraReturnHosts(): string[] {
  const hosts = (process.env.PAYMENT_RETURN_HOSTS ?? "").split(",").map((h) => h.trim().toLowerCase()).filter(Boolean);
  try {
    if (process.env.SITE_URL) hosts.push(new URL(process.env.SITE_URL).hostname);
  } catch {
    // ignore a malformed SITE_URL
  }
  return hosts;
}

// Only these sites may receive the student back after checkout.
export function safeReturnOrigin(origin: string | undefined, fallback: string): string {
  if (!origin) return fallback;
  try {
    const u = new URL(origin);
    const host = u.hostname;
    const allowed =
      host === "schoolofpurposeglobal.com" ||
      host.endsWith(".schoolofpurposeglobal.com") ||
      extraReturnHosts().includes(host) ||
      host === "localhost";
    if (!allowed || (u.protocol !== "https:" && host !== "localhost")) return fallback;
    return u.origin;
  } catch {
    return fallback;
  }
}
