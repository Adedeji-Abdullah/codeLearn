/**
 * Paystack API client (https://paystack.com/docs/api).
 *
 * How a payment works in this app:
 *   1. Learner clicks "Buy course". Our API calls `initializeTransaction()` with the
 *      price FROM OUR DATABASE (never a price sent by the browser).
 *   2. Paystack gives back an `authorization_url`. The browser goes there and the
 *      learner pays on Paystack's own secure page.
 *   3. Paystack redirects back to our frontend with `?reference=...`, and also
 *      calls our webhook. Either way we call `verifyTransaction()` to ask Paystack
 *      directly "did this really succeed, and for how much?" before enrolling.
 *
 * Amounts are in the SUBUNIT of the currency: kobo for NGN (₦1 = 100 kobo).
 */
import { createHmac, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";
import { AppError } from "./errors.js";

interface PaystackResponse<T> {
  status: boolean;
  message: string;
  data: T;
}

export interface InitializeResult {
  authorization_url: string;
  access_code: string;
  reference: string;
}

export interface VerifyResult {
  id: number;
  status: "success" | "failed" | "abandoned" | "ongoing" | "pending" | "processing" | "queued" | "reversed";
  reference: string;
  amount: number;
  currency: string;
  paid_at: string | null;
  channel: string;
  customer: { email: string };
  metadata: unknown;
}

async function paystackRequest<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(`${env.PAYSTACK_BASE_URL}${path}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${env.PAYSTACK_SECRET_KEY}`,
      "Content-Type": "application/json",
      ...init.headers,
    },
    // Don't let a slow Paystack response hang our server forever.
    signal: AbortSignal.timeout(15_000),
  });

  const body = (await response.json().catch(() => null)) as PaystackResponse<T> | null;
  if (!response.ok || !body?.status) {
    // 502 = "a service we depend on failed". We don't forward Paystack's raw message.
    throw new AppError(502, "The payment provider could not process this request. Please try again.", "PAYMENT_PROVIDER_ERROR");
  }
  return body.data;
}

export function initializeTransaction(input: {
  email: string;
  amount: number;
  currency: string;
  reference: string;
  callbackUrl: string;
  metadata: Record<string, string>;
}): Promise<InitializeResult> {
  return paystackRequest<InitializeResult>("/transaction/initialize", {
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
}

export function verifyTransaction(reference: string): Promise<VerifyResult> {
  return paystackRequest<VerifyResult>(`/transaction/verify/${encodeURIComponent(reference)}`);
}

/**
 * SECURITY: anyone on the internet can POST to our webhook URL. Paystack signs every
 * real webhook with HMAC-SHA512 of the raw body using our secret key. We recompute
 * the signature and compare in constant time; if it doesn't match, it's fake.
 */
export function isValidWebhookSignature(rawBody: Buffer, signature: string | undefined): boolean {
  if (!signature) return false;
  const expected = createHmac("sha512", env.PAYSTACK_SECRET_KEY).update(rawBody).digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(signature, "utf8");
  return a.length === b.length && timingSafeEqual(a, b);
}
