import type { VerifiedCharge } from "../payments.ts";
import type { PaymentProvider } from "./types.ts";

const API = "https://api.paystack.co";

const secret = () => (process.env.PAYSTACK_SECRET_KEY ?? "").trim();

const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), (b) => b.toString(16).padStart(2, "0")).join("");

// Constant-time compare so the signature cannot be guessed byte by byte.
function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

type PaystackVerifyData = {
  status?: string;
  reference?: string;
  amount?: number;
  currency?: string;
  paid_at?: string | null;
  channel?: string;
  fees?: number | null;
  authorization?: { last4?: string } | null;
};

const STATUS_MAP: Record<string, VerifiedCharge["status"]> = {
  success: "success",
  failed: "failed",
  abandoned: "abandoned",
  reversed: "failed",
};

export function toVerifiedCharge(d: PaystackVerifyData): VerifiedCharge {
  return {
    status: STATUS_MAP[d.status ?? ""] ?? "pending",
    reference: d.reference ?? "",
    amount: typeof d.amount === "number" ? d.amount : -1,
    currency: d.currency ?? "",
    paidAt: d.paid_at ?? undefined,
    channel: d.channel,
    last4: d.authorization?.last4,
    fees: typeof d.fees === "number" ? d.fees : undefined,
  };
}

async function call(path: string, init?: RequestInit): Promise<{ ok: boolean; httpStatus: number; body: { status?: boolean; message?: string; data?: unknown } }> {
  const res = await fetch(`${API}${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${secret()}`, "Content-Type": "application/json" },
  });
  const body = (await res.json().catch(() => ({}))) as { status?: boolean; message?: string; data?: unknown };
  return { ok: res.ok && body.status === true, httpStatus: res.status, body };
}

export const paystack: PaymentProvider = {
  name: "paystack",
  get ready() {
    return secret().length > 0;
  },
  async initialize(input) {
    const r = await call("/transaction/initialize", {
      method: "POST",
      body: JSON.stringify({
        email: input.email,
        amount: input.amount,
        currency: input.currency,
        reference: input.reference,
        callback_url: input.callbackUrl,
        metadata: input.metadata,
      }),
    });
    const url = (r.body.data as { authorization_url?: string } | undefined)?.authorization_url;
    if (!r.ok || !url) throw new Error(r.body.message ?? `Paystack could not start the payment (${r.httpStatus}).`);
    return { authorizationUrl: url };
  },
  async verify(reference) {
    const r = await call(`/transaction/verify/${encodeURIComponent(reference)}`);
    if (r.httpStatus === 404 || (r.httpStatus === 400 && !r.body.data)) return null;
    if (!r.ok || !r.body.data) throw new Error(r.body.message ?? `Paystack could not check the payment (${r.httpStatus}).`);
    return toVerifiedCharge(r.body.data as PaystackVerifyData);
  },
  async verifySignature(rawBody, signature) {
    if (!signature || !secret()) return false;
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey("raw", enc.encode(secret()), { name: "HMAC", hash: "SHA-512" }, false, ["sign"]);
    const expected = toHex(await crypto.subtle.sign("HMAC", key, enc.encode(rawBody)));
    return safeEqual(expected, signature.trim().toLowerCase());
  },
};

export function providerFor(name: "paystack"): PaymentProvider {
  switch (name) {
    case "paystack":
      return paystack;
  }
}
