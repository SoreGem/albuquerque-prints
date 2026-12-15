"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Banknote, CheckCircle2, Clock, ShieldCheck, ShoppingBag, Smartphone, Tag, X } from "lucide-react";
import { useCartStore } from "@/store";
import { StoreNavigationMenu } from "@/components/layout";
import { payWithRazorpay } from "@/lib/razorpayCheckout";
import { COD_ADVANCE, isCodAvailable } from "@/lib/orderPricing";
import {
  cleanPhoneInput,
  cleanPostalCodeInput,
  PHONE_ERROR,
  PHONE_PATTERN,
  POSTAL_CODE_ERROR,
  POSTAL_CODE_PATTERN,
} from "@/lib/customerValidation";
import type { CartItem, CustomerDetails, PaymentPlan, RazorpayCheckoutSession } from "@/types";
import AddressFields from "./AddressFields";

// "paying": the order is saved (and the cart cleared) while the Razorpay window is open.
type Outcome = "paying" | "paid" | "manual" | "awaiting_payment";

interface AppliedCoupon {
  code: string;
  discount: number;
  description: string;
}

// Contact fields; the delivery address fields are in AddressFields.
const CONTACT_FIELDS: { field: "name" | "email" | "phone"; label: string; type: string; autoComplete: string }[] = [
  { field: "name", label: "Full name", type: "text", autoComplete: "name" },
  { field: "email", label: "Email (for your order confirmation)", type: "email", autoComplete: "email" },
  { field: "phone", label: "Mobile number (10 digits)", type: "tel", autoComplete: "tel-national" },
];

const EMPTY_DETAILS: CustomerDetails = {
  name: "",
  email: "",
  phone: "",
  address: "",
  locality: "",
  city: "",
  state: "",
  postalCode: "",
};

/**
 * One key per checkout attempt, so a repeated "Pay" request returns the same order.
 * getRandomValues also works on plain http (e.g. testing from a phone on the LAN),
 * where crypto.randomUUID is unavailable.
 */
function newRequestKey() {
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}
// Remembered in this browser so a retried order does not need the address typed again.
const DETAILS_STORAGE_KEY = "wallfy-checkout-details";

/**
 * Details saved by the last order in this browser. On the server there is no
 * localStorage, and the form is only shown once the (browser-stored) cart has
 * items, so reading it while creating the state is safe.
 */
function loadSavedDetails(): CustomerDetails {
  if (typeof window === "undefined") return EMPTY_DETAILS;
  try {
    const saved = JSON.parse(localStorage.getItem(DETAILS_STORAGE_KEY) ?? "null") as Partial<CustomerDetails> | null;
    if (!saved || typeof saved !== "object") return EMPTY_DETAILS;
    const text = (field: keyof CustomerDetails) => (typeof saved[field] === "string" ? saved[field] : "");
    return {
      name: text("name"),
      email: text("email"),
      phone: cleanPhoneInput(text("phone")),
      address: text("address"),
      locality: text("locality"),
      city: text("city"),
      state: text("state"),
      postalCode: cleanPostalCodeInput(text("postalCode")),
    };
  } catch {
    return EMPTY_DETAILS;
  }
}

export default function CheckoutPage() {
  const { items, getSubtotal, clearCart, retryOf, restoreOrder } = useCartStore();
  const [details, setDetails] = useState<CustomerDetails>(loadSavedDetails);
  const [requestKey, setRequestKey] = useState(newRequestKey);
  // Items of the order just placed, so "Retry payment" can put them back in the cart.
  const [placedItems, setPlacedItems] = useState<CartItem[]>([]);
  const [outcome, setOutcome] = useState<Outcome | null>(null);
  const [trackingCode, setTrackingCode] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [onlinePayments, setOnlinePayments] = useState<boolean | null>(null);
  const [paymentPlan, setPaymentPlan] = useState<PaymentPlan>("prepaid");
  const [couponInput, setCouponInput] = useState("");
  const [coupon, setCoupon] = useState<AppliedCoupon | null>(null);
  const [couponError, setCouponError] = useState("");
  const [applyingCoupon, setApplyingCoupon] = useState(false);
  // Cash left to pay on delivery for the order just placed (COD only).
  const [codBalanceDue, setCodBalanceDue] = useState(0);

  const subtotal = getSubtotal();
  const discount = coupon?.discount ?? 0;
  const total = subtotal - discount;
  const codOffered = Boolean(onlinePayments) && isCodAvailable(total);
  const plan: PaymentPlan = paymentPlan === "cod" && codOffered ? "cod" : "prepaid";
  const payNow = plan === "cod" ? COD_ADVANCE : total;

  async function applyCouponCode() {
    const code = couponInput.trim();
    if (!code) return;
    setCouponError("");
    setApplyingCoupon(true);
    try {
      const response = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, subtotal }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "This coupon code is not valid.");
      setCoupon(data as AppliedCoupon);
      setCouponInput("");
    } catch (error) {
      setCoupon(null);
      setCouponError(error instanceof Error ? error.message : "This coupon code is not valid.");
    } finally {
      setApplyingCoupon(false);
    }
  }

  useEffect(() => {
    fetch("/api/payments/config")
      .then((response) => response.json())
      .then((data: { onlinePayments?: boolean }) => setOnlinePayments(Boolean(data.onlinePayments)))
      .catch(() => setOnlinePayments(false));
  }, []);

  function updateContact(field: "name" | "email" | "phone", value: string) {
    const cleaned = field === "phone" ? cleanPhoneInput(value) : value;
    setDetails((current) => ({ ...current, [field]: cleaned }));
  }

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

  /**
   * Back to the checkout form with the same posters (and address), to choose
   * online payment or COD again. We are already on /checkout, so clearing the
   * outcome is enough to show the form.
   */
  function retryPayment() {
    restoreOrder(placedItems, trackingCode);
    setRequestKey(newRequestKey());
    setSubmitError("");
    setOutcome(null);
    window.scrollTo({ top: 0 });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (items.length === 0) return;
    setSubmitError("");

    const customer: CustomerDetails = {
      name: details.name.trim(),
      email: details.email.trim(),
      phone: details.phone,
      address: details.address.trim(),
      locality: details.locality?.trim() ?? "",
      city: details.city.trim(),
      state: details.state?.trim() ?? "",
      postalCode: details.postalCode,
    };
    // Everything except locality is required.
    const required = [customer.name, customer.email, customer.phone, customer.address, customer.city, customer.state, customer.postalCode];
    if (required.some((value) => !value)) {
      setSubmitError("Please complete all customer details.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer.email)) {
      setSubmitError("Enter a valid email address. Your order confirmation is sent there.");
      return;
    }
    if (!PHONE_PATTERN.test(customer.phone)) {
      setSubmitError(PHONE_ERROR);
      return;
    }
    if (!POSTAL_CODE_PATTERN.test(customer.postalCode)) {
      setSubmitError(POSTAL_CODE_ERROR);
      return;
    }
    setSubmitting(true);
    try {
      const response = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          customer,
          items,
          couponCode: coupon?.code ?? null,
          paymentPlan: plan,
          replacesOrder: retryOf,
          requestKey,
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Unable to place order.");
      // The next checkout (e.g. after Retry) is a new attempt with a new key.
      setRequestKey(newRequestKey());
      setTrackingCode(data.tracking_code);
      setCodBalanceDue(Number(data.cod_balance) || 0);
      setPlacedItems(items);
      try {
        localStorage.setItem(DETAILS_STORAGE_KEY, JSON.stringify(customer));
      } catch {
        // Private browsing can block storage; remembering details is optional.
      }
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
            Your order is saved but the payment was not completed. Retry to choose online payment or cash on
            delivery again.
          </p>
          <p className="font-mono font-bold text-yellow-400">{trackingCode}</p>
          {submitError && <p className="text-xs text-red-400">{submitError}</p>}
          <button
            type="button"
            onClick={retryPayment}
            disabled={placedItems.length === 0}
            className="w-full py-3 bg-yellow-400 hover:bg-yellow-300 disabled:opacity-60 text-neutral-950 font-black text-xs uppercase"
          >
            Retry payment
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
            {outcome === "paid" ? (codBalanceDue > 0 ? "Order confirmed" : "Payment successful") : "Order received"}
          </h1>
          <p className="text-sm text-neutral-400">
            {outcome === "paid"
              ? codBalanceDue > 0
                ? `Your ₹${COD_ADVANCE} advance is received and your batch is queued for printing.`
                : "Your payment is confirmed and your batch is queued for printing."
              : "Your batch has been placed. We will contact you to confirm payment before printing."}
          </p>
          {outcome === "paid" && codBalanceDue > 0 && (
            <p className="border border-yellow-400/40 bg-yellow-400/5 p-3 text-sm text-yellow-200">
              Please keep <strong>₹{codBalanceDue}</strong> ready to pay in cash on delivery.
            </p>
          )}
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
        <form onSubmit={handleSubmit} className="grid md:grid-cols-[1fr_300px] gap-6">
          <div className="space-y-4 bg-neutral-900 border border-neutral-800 p-5">
            {retryOf && (
              <p className="border border-yellow-400/40 bg-yellow-400/5 p-3 text-xs text-yellow-200">
                Placing this order replaces your unpaid order{" "}
                <span className="font-mono font-bold">{retryOf}</span>. Choose online payment or cash on delivery below.
              </p>
            )}
            {CONTACT_FIELDS.map(({ field, label, type, autoComplete }) => {
              const isPhone = field === "phone";
              const value = details[field];
              const incomplete = isPhone && value.length > 0 && value.length < 10;
              return (
                <label key={field} className="block text-xs font-mono uppercase text-neutral-400">
                  {label}
                  <input
                    name={field}
                    type={type}
                    autoComplete={autoComplete}
                    required
                    value={value}
                    onChange={(event) => updateContact(field, event.target.value)}
                    {...(isPhone && { inputMode: "numeric" as const, pattern: "\\d{10}", title: PHONE_ERROR })}
                    className={`mt-2 w-full px-3 py-2.5 bg-neutral-950 border text-white outline-none focus:border-yellow-400 ${
                      incomplete ? "border-yellow-400/60" : "border-neutral-700"
                    } ${isPhone ? "font-mono tracking-wider" : ""}`}
                  />
                  {incomplete && (
                    <span className="mt-1 block normal-case text-[11px] text-yellow-400">{value.length}/10 digits</span>
                  )}
                </label>
              );
            })}
            <AddressFields details={details} setDetails={setDetails} />
          </div>
          <aside className="h-fit bg-neutral-900 border border-neutral-800 p-5 space-y-5">
            {/* Coupon */}
            <div className="space-y-2">
              <p className="flex items-center gap-1.5 text-xs font-mono uppercase text-neutral-400">
                <Tag className="h-3.5 w-3.5" /> Coupon
              </p>
              {coupon ? (
                <div className="flex items-center justify-between gap-2 border border-emerald-500/40 bg-emerald-500/5 px-3 py-2 text-xs">
                  <span>
                    <span className="font-mono font-bold text-emerald-300">{coupon.code}</span>
                    <span className="text-neutral-400"> · {coupon.description}</span>
                  </span>
                  <button type="button" onClick={() => setCoupon(null)} aria-label="Remove coupon" className="text-neutral-400 hover:text-white">
                    <X className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <input
                    value={couponInput}
                    onChange={(event) => setCouponInput(event.target.value)}
                    onKeyDown={(event) => {
                      // Enter applies the coupon instead of submitting the order.
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void applyCouponCode();
                      }
                    }}
                    placeholder="Enter code"
                    maxLength={40}
                    className="min-w-0 flex-1 px-3 py-2 bg-neutral-950 border border-neutral-700 font-mono text-xs uppercase text-white outline-none focus:border-yellow-400"
                  />
                  <button
                    type="button"
                    onClick={applyCouponCode}
                    disabled={applyingCoupon || !couponInput.trim()}
                    className="border border-neutral-600 px-3 text-xs font-bold uppercase text-neutral-200 hover:border-yellow-400 disabled:opacity-50"
                  >
                    {applyingCoupon ? "..." : "Apply"}
                  </button>
                </div>
              )}
              {couponError && <p className="text-xs text-red-400">{couponError}</p>}
            </div>

            {/* Payment method */}
            {onlinePayments && (
              <fieldset className="space-y-2">
                <legend className="mb-2 text-xs font-mono uppercase text-neutral-400">Payment</legend>
                <label className={`flex cursor-pointer gap-3 border p-3 text-xs ${plan === "prepaid" ? "border-yellow-400 bg-yellow-400/5" : "border-neutral-700"}`}>
                  <input type="radio" name="paymentPlan" checked={plan === "prepaid"} onChange={() => setPaymentPlan("prepaid")} className="mt-0.5 accent-yellow-400" />
                  <span>
                    <span className="flex items-center gap-1.5 font-bold text-white"><Smartphone className="h-3.5 w-3.5" /> Pay online</span>
                    <span className="mt-0.5 block text-neutral-400">UPI, cards, net banking or wallets</span>
                  </span>
                </label>
                <label
                  className={`flex gap-3 border p-3 text-xs ${codOffered ? "cursor-pointer" : "cursor-not-allowed opacity-50"} ${plan === "cod" ? "border-yellow-400 bg-yellow-400/5" : "border-neutral-700"}`}
                >
                  <input type="radio" name="paymentPlan" checked={plan === "cod"} disabled={!codOffered} onChange={() => setPaymentPlan("cod")} className="mt-0.5 accent-yellow-400" />
                  <span>
                    <span className="flex items-center gap-1.5 font-bold text-white"><Banknote className="h-3.5 w-3.5" /> Cash on delivery</span>
                    <span className="mt-0.5 block text-neutral-400">
                      {codOffered
                        ? `Pay ₹${COD_ADVANCE} now, ₹${total - COD_ADVANCE} in cash on delivery.`
                        : `Available on orders above ₹${COD_ADVANCE}.`}
                    </span>
                  </span>
                </label>
                {plan === "cod" && (
                  <p className="border border-yellow-400/40 bg-yellow-400/5 p-2.5 text-[11px] leading-relaxed text-yellow-200">
                    The ₹{COD_ADVANCE} advance confirms your order and is adjusted in the total. It is{" "}
                    <strong>non-refundable</strong> if you cancel or refuse the parcel at delivery.
                  </p>
                )}
              </fieldset>
            )}

            {/* Totals */}
            <div className="space-y-1.5 border-t border-neutral-800 pt-4 text-sm">
              <div className="flex justify-between text-neutral-400">
                <span>Subtotal</span>
                <span>₹{subtotal}</span>
              </div>
              {discount > 0 && (
                <div className="flex justify-between text-emerald-400">
                  <span>Coupon ({coupon?.code})</span>
                  <span>−₹{discount}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-neutral-400">Total</span>
                <span className="text-yellow-400 font-black text-xl">₹{total}</span>
              </div>
              {plan === "cod" && (
                <>
                  <div className="flex justify-between text-xs text-neutral-300">
                    <span>Pay now (advance)</span>
                    <span>₹{COD_ADVANCE}</span>
                  </div>
                  <div className="flex justify-between text-xs text-neutral-300">
                    <span>Cash on delivery</span>
                    <span>₹{total - COD_ADVANCE}</span>
                  </div>
                </>
              )}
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
              {submitting
                ? "Processing..."
                : onlinePayments
                  ? plan === "cod"
                    ? `Pay ₹${payNow} advance`
                    : `Pay ₹${payNow}`
                  : "Place order"}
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
