"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, Clock, ShieldCheck, ShoppingBag } from "lucide-react";
import { useCartStore } from "@/store";
import { StoreNavigationMenu } from "@/components/layout";
import { payWithRazorpay } from "@/lib/razorpayCheckout";
import type { RazorpayCheckoutSession } from "@/types";

// "paying": the order is saved (and the cart cleared) while the Razorpay window is open.
type Outcome = "paying" | "paid" | "manual" | "awaiting_payment";

export default function CheckoutPage() {
  const { items, getSubtotal, clearCart } = useCartStore();
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [onlinePayments, setOnlinePayments] = useState<boolean | null>(null);

  const subtotal = getSubtotal();

  useEffect(() => {
    fetch("/api/payments/config")
      .then((response) => response.json())
      .then((data: { onlinePayments?: boolean }) => setOnlinePayments(Boolean(data.onlinePayments)))
      .catch(() => setOnlinePayments(false));
  }, []);

  async function collectPayment(session: RazorpayCheckoutSession) {
    setSubmitError("");
    setSubmitting(true);
    try {
      const result = await payWithRazorpay(session);
      if (result.outcome === "paid") {
        setOutcome("paid");
      } else {
        setOutcome("awaiting_payment");
        if (result.outcome === "failed") setSubmitError(result.message);
      }
    } catch (error) {
      setOutcome("awaiting_payment");
      setSubmitError(error instanceof Error ? error.message : "Unable to open payment window.");
    } finally {
      setSubmitting(false);
    }
  }

  async function retryPayment() {
    setSubmitError("");
    setSubmitting(true);
    try {
      const response = await fetch("/api/payments/razorpay/retry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ trackingCode }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to restart payment.");
      await collectPayment(data.payment);
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to restart payment.");
      setSubmitting(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (items.length === 0) return;
    setSubmitError("");

    const form = new FormData(event.currentTarget);
    const requiredFields = ["name", "email", "phone", "address", "city", "postalCode"];
    if (requiredFields.some((field) => !String(form.get(field) ?? "").trim())) {
      setSubmitError("Please complete all customer details.");
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer: {
            name: String(form.get("name")),
            email: String(form.get("email")),
            phone: String(form.get("phone")),
            address: String(form.get("address")),
            city: String(form.get("city")),
            postalCode: String(form.get("postalCode")),
          },
          items,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to place order.");
      setTrackingCode(data.tracking_code);
      // The order is saved server-side, so the cart can be cleared before paying.
      clearCart();
      if (data.payment) {
        setOutcome("paying");
        await collectPayment(data.payment as RazorpayCheckoutSession);
      } else {
        setOutcome("manual");
        setSubmitting(false);
      }
    } catch (error) {
      setSubmitError(error instanceof Error ? error.message : "Unable to place order.");
      setSubmitting(false);
    }
  }

  if (outcome === "paying") {
    return (
      <main className="relative min-h-screen bg-neutral-950 text-neutral-100 grid place-items-center px-4">
        <div className="max-w-md text-center space-y-5 border border-yellow-400/40 bg-neutral-900 p-8">
          <ShieldCheck className="w-12 h-12 text-yellow-400 mx-auto" />
          <h1 className="text-2xl font-black uppercase">Complete your payment</h1>
          <p className="text-sm text-neutral-400">
            Your order is saved. Finish paying in the Razorpay window; this page updates when you are done.
          </p>
          <p className="font-mono font-bold text-yellow-400">{trackingCode}</p>
        </div>
      </main>
    );
  }

  if (outcome === "awaiting_payment") {
    return (
      <main className="relative min-h-screen bg-neutral-950 text-neutral-100 grid place-items-center px-4">
        <div className="absolute right-4 top-4">
          <StoreNavigationMenu />
        </div>
        <div className="max-w-md text-center space-y-5 border border-yellow-400/40 bg-neutral-900 p-8">
          <Clock className="w-12 h-12 text-yellow-400 mx-auto" />
          <h1 className="text-2xl font-black uppercase">Payment pending</h1>
          <p className="text-sm text-neutral-400">
            Your order is saved but the payment was not completed. You can try again now.
          </p>
          <p className="font-mono font-bold text-yellow-400">{trackingCode}</p>
          {submitError && <p className="text-xs text-red-400">{submitError}</p>}
          <button
            type="button"
            onClick={retryPayment}
            disabled={submitting}
            className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-neutral-950 font-black text-xs uppercase"
          >
            {submitting ? "Opening payment..." : "Retry payment"}
          </button>
          <Link href={`/track/${trackingCode}`} className="inline-block text-xs text-emerald-400 underline">
            View order status
          </Link>
        </div>
      </main>
    );
  }

  if (outcome) {
    return (
      <main className="relative min-h-screen bg-neutral-950 text-neutral-100 grid place-items-center px-4">
        <div className="absolute right-4 top-4">
          <StoreNavigationMenu />
        </div>
        <div className="max-w-md text-center space-y-5 border border-emerald-500/40 bg-neutral-900 p-8">
          <CheckCircle2 className="w-12 h-12 text-emerald-400 mx-auto" />
          <h1 className="text-2xl font-black uppercase">
            {outcome === "paid" ? "Payment successful" : "Order received"}
          </h1>
          <p className="text-sm text-neutral-400">
            {outcome === "paid"
              ? "Your payment is confirmed and your batch is queued for printing."
              : "Your batch has been placed. We will contact you to confirm payment before printing."}
          </p>
          {trackingCode && (
            <div className="border border-neutral-700 bg-neutral-950 p-3">
              <p className="text-xs text-neutral-500 uppercase">Tracking code</p>
              <p className="mt-1 font-mono font-bold text-yellow-400">{trackingCode}</p>
              <Link href={`/track/${trackingCode}`} className="mt-3 inline-block text-xs text-emerald-400 underline">
                Track this order
              </Link>
            </div>
          )}
          <Link href="/" className="inline-block px-5 py-3 bg-yellow-400 text-neutral-950 font-bold text-xs uppercase">
            Return to catalog
          </Link>
        </div>
      </main>
    );
  }

  if (items.length === 0) {
    return (
      <main className="relative min-h-screen bg-neutral-950 text-neutral-100 grid place-items-center px-4">
        <div className="absolute right-4 top-4">
          <StoreNavigationMenu />
        </div>
        <div className="max-w-md text-center space-y-5">
          <ShoppingBag className="w-12 h-12 text-neutral-600 mx-auto" />
          <h1 className="text-2xl font-black uppercase">Your batch is empty</h1>
          <p className="text-sm text-neutral-400">Add at least one poster before checkout.</p>
          <Link href="/" className="inline-block px-5 py-3 bg-yellow-400 text-neutral-950 font-bold text-xs uppercase">
            Browse posters
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 px-4 py-10">
      <div className="max-w-3xl mx-auto">
        <div className="mb-8 flex items-center justify-between gap-3">
          <Link href="/cart" className="inline-flex items-center gap-2 text-xs font-mono text-neutral-400 hover:text-yellow-400 uppercase">
            <ArrowLeft className="w-4 h-4" /> Back to cart
          </Link>
          <StoreNavigationMenu />
        </div>
        <h1 className="text-3xl font-black uppercase mb-8">Checkout</h1>
        <form onSubmit={handleSubmit} className="grid md:grid-cols-[1fr_240px] gap-6">
          <div className="space-y-4 bg-neutral-900 border border-neutral-800 p-5">
            {[
              ["name", "Full name", "text"],
              ["email", "Email", "email"],
              ["phone", "Phone", "tel"],
              ["address", "Street address", "text"],
              ["city", "City", "text"],
              ["postalCode", "Postal code", "text"],
            ].map(([field, label, type]) => (
              <label key={field} className="block text-xs font-mono uppercase text-neutral-400">
                {label}
                <input
                  name={field}
                  type={type}
                  required
                  className="mt-2 w-full px-3 py-2.5 bg-neutral-950 border border-neutral-700 text-white outline-none focus:border-yellow-400"
                />
              </label>
            ))}
          </div>
          <aside className="h-fit bg-neutral-900 border border-neutral-800 p-5 space-y-5">
            <div className="flex justify-between text-sm">
              <span className="text-neutral-400">Total</span>
              <span className="text-yellow-400 font-black text-xl">₹{subtotal}</span>
            </div>
            {onlinePayments === false && (
              <p className="border border-neutral-700 bg-neutral-950 p-3 text-xs text-neutral-400">
                Online payment is not available yet. Place your order and we will contact you to confirm payment.
              </p>
            )}
            {onlinePayments && (
              <p className="flex items-start gap-2 text-xs text-neutral-400">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
                Secure payment by Razorpay: UPI, cards, net banking and wallets.
              </p>
            )}
            {submitError && <p className="text-xs text-red-400">{submitError}</p>}
            <button type="submit" disabled={submitting || onlinePayments === null} className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-neutral-950 font-black text-xs uppercase">
              {submitting ? "Processing..." : onlinePayments ? `Pay ₹${subtotal}` : "Place order"}
            </button>
            <p className="text-[10px] leading-relaxed text-neutral-500">
              By placing this order you agree to our{" "}
              <Link href="/policies/terms" className="underline hover:text-neutral-300">Terms</Link>,{" "}
              <Link href="/policies/refunds" className="underline hover:text-neutral-300">Refund Policy</Link> and{" "}
              <Link href="/policies/shipping" className="underline hover:text-neutral-300">Shipping Policy</Link>.
            </p>
          </aside>
        </form>
      </div>
    </main>
  );
}
