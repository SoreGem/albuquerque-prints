"use client";

import type { RazorpayCheckoutSession } from "@/types";
import { STORE_DETAILS } from "@/constants";

interface RazorpaySuccess {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

interface RazorpayInstance {
  open(): void;
  on(event: "payment.failed", handler: (response: { error?: { description?: string } }) => void): void;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => RazorpayInstance;
  }
}

const CHECKOUT_SCRIPT = "https://checkout.razorpay.com/v1/checkout.js";
let scriptPromise: Promise<void> | null = null;

function loadCheckoutScript() {
  if (window.Razorpay) return Promise.resolve();
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = CHECKOUT_SCRIPT;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      scriptPromise = null;
      reject(new Error("Could not load Razorpay Checkout. Check your connection and try again."));
    };
    document.body.appendChild(script);
  });
  return scriptPromise;
}

export type CheckoutResult =
  | { outcome: "paid" }
  | { outcome: "dismissed" }
  | { outcome: "failed"; message: string };

/** Opens Razorpay Checkout and, on success, has the server verify the payment signature. */
export async function payWithRazorpay(session: RazorpayCheckoutSession): Promise<CheckoutResult> {
  await loadCheckoutScript();
  if (!window.Razorpay) throw new Error("Razorpay Checkout is unavailable.");
  const Razorpay = window.Razorpay;

  return new Promise<CheckoutResult>((resolve) => {
    let lastFailure = "";
    const checkout = new Razorpay({
      key: session.keyId,
      order_id: session.razorpayOrderId,
      amount: session.amount,
      currency: session.currency,
      name: STORE_DETAILS.brandName,
      description: `Order ${session.trackingCode}`,
      prefill: session.prefill,
      notes: { tracking_code: session.trackingCode },
      theme: { color: "#facc15" },
      // UPI first. Typing a UPI ID ("collect") is hidden: on phones Razorpay then
      // lists the installed UPI apps (GPay, PhonePe, Paytm…) and opens the one
      // chosen; on desktop it shows a QR code to scan. Cards, netbanking and
      // wallets stay available below.
      config: {
        display: {
          blocks: {
            upi: {
              name: "Pay using any UPI app",
              instruments: [{ method: "upi" }],
            },
          },
          sequence: ["block.upi"],
          hide: [{ method: "upi", flows: ["collect"] }],
          preferences: { show_default_blocks: true },
        },
      },
      handler: async (response: RazorpaySuccess) => {
        try {
          const verify = await fetch("/api/payments/razorpay/verify", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(response),
          });
          if (!verify.ok) {
            const data = await verify.json().catch(() => ({}));
            resolve({ outcome: "failed", message: data.error || "Payment could not be verified." });
            return;
          }
          resolve({ outcome: "paid" });
        } catch {
          // The webhook will still confirm the payment server-side.
          resolve({ outcome: "paid" });
        }
      },
      modal: {
        ondismiss: () =>
          resolve(lastFailure ? { outcome: "failed", message: lastFailure } : { outcome: "dismissed" }),
      },
    });
    checkout.on("payment.failed", (response) => {
      lastFailure = response.error?.description || "Payment failed.";
    });
    checkout.open();
  });
}
