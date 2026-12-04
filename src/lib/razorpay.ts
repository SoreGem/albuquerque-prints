import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Razorpay integration. Everything here stays switched off until
 * RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET are set (see README.md).
 * Only the REST API is used (no SDK), so it runs on Cloudflare Workers.
 */
export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret: string | null;
  mode: "test" | "live";
}

export function getRazorpayConfig(): RazorpayConfig | null {
  const keyId = process.env.RAZORPAY_KEY_ID?.trim();
  const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
  if (!keyId || !keySecret) return null;
  return {
    keyId,
    keySecret,
    webhookSecret: process.env.RAZORPAY_WEBHOOK_SECRET?.trim() || null,
    mode: keyId.startsWith("rzp_live_") ? "live" : "test",
  };
}

export async function createRazorpayOrder(
  config: RazorpayConfig,
  input: { amountPaise: number; receipt: string; notes?: Record<string, string> },
): Promise<{ id: string; amount: number; currency: "INR" }> {
  const response = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${btoa(`${config.keyId}:${config.keySecret}`)}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: input.amountPaise,
      currency: "INR",
      receipt: input.receipt.slice(0, 40),
      notes: input.notes,
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Razorpay order creation failed (${response.status}): ${detail.slice(0, 300)}`);
  }
  const data = (await response.json()) as { id: string; amount: number; currency: "INR" };
  return { id: data.id, amount: data.amount, currency: data.currency };
}

function safeEqualHex(expected: string, actual: string) {
  const expectedBytes = Buffer.from(expected, "utf8");
  const actualBytes = Buffer.from(actual, "utf8");
  return expectedBytes.length === actualBytes.length && timingSafeEqual(expectedBytes, actualBytes);
}

/** Verifies the signature Razorpay Checkout returns to the browser after a payment. */
export function verifyPaymentSignature(
  config: RazorpayConfig,
  razorpayOrderId: string,
  razorpayPaymentId: string,
  signature: string,
) {
  const expected = createHmac("sha256", config.keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest("hex");
  return safeEqualHex(expected, signature);
}

/** Verifies the X-Razorpay-Signature header of a webhook request against the raw body. */
export function verifyWebhookSignature(webhookSecret: string, rawBody: string, signature: string) {
  const expected = createHmac("sha256", webhookSecret).update(rawBody).digest("hex");
  return safeEqualHex(expected, signature);
}
