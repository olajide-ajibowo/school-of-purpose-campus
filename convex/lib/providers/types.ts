import type { Currency } from "../pricing.ts";
import type { VerifiedCharge } from "../payments.ts";

// Every payment gateway looks like this to the rest of the app, so another one
// (for example Flutterwave) can be added without touching course or access logic.
export type InitializeInput = {
  email: string;
  amount: number;
  currency: Currency;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, string | number>;
};

export type PaymentProvider = {
  name: "paystack";
  ready: boolean;
  initialize(input: InitializeInput): Promise<{ authorizationUrl: string }>;
  // null when the provider has never heard of the reference.
  verify(reference: string): Promise<VerifiedCharge | null>;
  // Checks a webhook really came from the provider.
  verifySignature(rawBody: string, signature: string | null): Promise<boolean>;
};
