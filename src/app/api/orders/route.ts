import { NextRequest, NextResponse, after } from "next/server";
import { randomUUID } from "node:crypto";
import {
  cancelReplacedOrder,
  createOrder,
  getCoupon,
  getOrderByRequestKey,
  getPosterForOrder,
  isUniqueConstraintError,
} from "@/lib/storeDb";
import { PHONE_ERROR, PHONE_PATTERN, POSTAL_CODE_ERROR, POSTAL_CODE_PATTERN } from "@/lib/customerValidation";
import { applyCoupon, COD_ADVANCE, codBalance, isCodAvailable, normalizeCouponCode } from "@/lib/orderPricing";
import { createRazorpayOrder, getRazorpayConfig, type RazorpayConfig } from "@/lib/razorpay";
import { GLASS_COVER_ADDON, POSTER_COVERS } from "@/data";
import { getSiteUrl } from "@/lib/email";
import { sendOrderConfirmation } from "@/lib/orderEmails";
import type { CustomerDetails, OrderItem, PosterFrame, RazorpayCheckoutSession, StoreOrder } from "@/types";

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export async function POST(request: NextRequest) {
  const body: unknown = await request.json();
  if (!isRecord(body) || !Array.isArray(body.items) || body.items.length === 0) {
    return NextResponse.json({ error: "Cart is empty." }, { status: 400 });
  }
  if (body.items.length > 50) {
    return NextResponse.json({ error: "Too many different items in one order." }, { status: 400 });
  }
  // The checkout page sends one key per checkout attempt. A repeated request
  // (double tap, network retry) gets the order already made for that key.
  const requestKey =
    typeof body.requestKey === "string" && /^[A-Za-z0-9-]{16,64}$/.test(body.requestKey) ? body.requestKey : null;
  if (requestKey) {
    const existing = await getOrderByRequestKey(requestKey);
    if (existing) return orderResponse(existing, getRazorpayConfig(), 200);
  }
  const customer = body.customer;
  if (!isRecord(customer)) {
    return NextResponse.json({ error: "Complete customer details are required." }, { status: 400 });
  }
  const required = ["name", "email", "phone", "address", "city", "state", "postalCode"];
  if (required.some((field) => typeof customer[field] !== "string" || !customer[field].trim())) {
    return NextResponse.json({ error: "Complete customer details are required." }, { status: 400 });
  }
  const cleanCustomer: CustomerDetails = {
    name: String(customer.name).trim().slice(0, 160),
    email: String(customer.email).trim().slice(0, 254),
    phone: String(customer.phone).trim(),
    address: String(customer.address).trim().slice(0, 300),
    locality: typeof customer.locality === "string" ? customer.locality.trim().slice(0, 200) : "",
    city: String(customer.city).trim().slice(0, 120),
    state: String(customer.state).trim().slice(0, 80),
    postalCode: String(customer.postalCode).trim(),
  };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanCustomer.email)) {
    return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  }
  if (!PHONE_PATTERN.test(cleanCustomer.phone)) {
    return NextResponse.json({ error: PHONE_ERROR }, { status: 400 });
  }
  if (!POSTAL_CODE_PATTERN.test(cleanCustomer.postalCode)) {
    return NextResponse.json({ error: POSTAL_CODE_ERROR }, { status: 400 });
  }
  // Retry payment: the unpaid order these items came from (cancelled below once the new one exists).
  const replacesOrder =
    typeof body.replacesOrder === "string" ? body.replacesOrder.trim().toUpperCase().slice(0, 40) : null;

  const orderItems: OrderItem[] = [];
  for (const rawItem of body.items) {
    if (!isRecord(rawItem)) {
      return NextResponse.json({ error: "One or more cart items are invalid." }, { status: 400 });
    }
    const item = rawItem;
    if (
      typeof item.posterId !== "string" ||
      typeof item.size !== "string" ||
      !["A4", "A3", "A2"].includes(item.size) ||
      typeof item.frame !== "string" ||
      !(POSTER_COVERS as readonly string[]).includes(item.frame) ||
      typeof item.quantity !== "number" ||
      !Number.isInteger(item.quantity) ||
      item.quantity < 1 ||
      item.quantity > 100
    ) {
      return NextResponse.json({ error: "One or more cart items are invalid." }, { status: 400 });
    }

    const poster = await getPosterForOrder(item.posterId);
    if (!poster) {
      return NextResponse.json({ error: "A poster in your cart is no longer available." }, { status: 400 });
    }
    const size = item.size as OrderItem["size"];
    const frame = item.frame as PosterFrame;
    const variant = poster.variants.find((candidate) => candidate.size === size && candidate.frame === frame);
    const sizeAddons = { A4: 0, A3: 200, A2: 500 };
    if (!variant && poster.variants.length > 0) {
      return NextResponse.json(
        { error: `${poster.title} is not available in ${size} with a ${frame.toLowerCase()} cover.` },
        { status: 400 },
      );
    }
    const unitPrice =
      variant?.price ?? poster.base_price + sizeAddons[size] + (frame === "Glass" ? GLASS_COVER_ADDON : 0);
    orderItems.push({
      posterId: poster.id,
      title: poster.title,
      slug: poster.slug,
      imageUrl: poster.image_url,
      chemicalCode: poster.chemical_code,
      size,
      frame,
      unitPrice,
      quantity: item.quantity,
    });
  }
  const subtotal = orderItems.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
  if (!Number.isSafeInteger(subtotal)) {
    return NextResponse.json({ error: "Order total is invalid." }, { status: 400 });
  }

  if (subtotal <= 0) {
    return NextResponse.json({ error: "Order total is invalid." }, { status: 400 });
  }

  // Coupon: re-checked here, whatever the checkout page showed.
  let discount = 0;
  let couponCode: string | null = null;
  if (typeof body.couponCode === "string" && body.couponCode.trim()) {
    const code = normalizeCouponCode(body.couponCode).slice(0, 40);
    const result = applyCoupon(await getCoupon(code), subtotal);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    discount = result.discount;
    couponCode = result.code;
  }
  const total = subtotal - discount;

  const trackingCode = `AP${randomUUID().replace(/-/g, "").slice(0, 12).toUpperCase()}`;
  const razorpay = getRazorpayConfig();

  if (!razorpay) {
    // Online payments are not connected yet: record the order and collect payment manually.
    const saved = await saveOrder({
      trackingCode,
      customer: cleanCustomer,
      items: orderItems,
      subtotal,
      discount,
      couponCode,
      paymentPlan: "prepaid",
      onlineAmount: 0,
      paymentMethod: "manual",
      razorpayOrderId: null,
      requestKey,
    });
    if (!saved.created) return orderResponse(saved.order, null, 200);
    if (replacesOrder) await cancelReplacedOrder(replacesOrder, cleanCustomer.email);
    // Nothing to pay online, so the order is confirmed now. Razorpay orders are
    // emailed only once the payment is verified (verify route / webhook).
    const siteUrl = getSiteUrl(request);
    after(() => sendOrderConfirmation(saved.order, siteUrl));
    return orderResponse(saved.order, null, 201);
  }

  // Cash on delivery: only the advance is charged now; the rest is cash on delivery.
  const paymentPlan = body.paymentPlan === "cod" ? "cod" : "prepaid";
  if (paymentPlan === "cod" && !isCodAvailable(total)) {
    return NextResponse.json(
      { error: `Cash on delivery is available on orders above ₹${COD_ADVANCE}. Please pay online.` },
      { status: 400 },
    );
  }
  const onlineAmount = paymentPlan === "cod" ? COD_ADVANCE : total;

  let razorpayOrder;
  try {
    razorpayOrder = await createRazorpayOrder(razorpay, {
      amountPaise: onlineAmount * 100,
      receipt: trackingCode,
      notes: { tracking_code: trackingCode, payment_plan: paymentPlan },
    });
  } catch (error) {
    console.error(error);
    return NextResponse.json(
      { error: "Payment gateway is unavailable right now. Please try again shortly." },
      { status: 502 },
    );
  }

  const saved = await saveOrder({
    trackingCode,
    customer: cleanCustomer,
    items: orderItems,
    subtotal,
    discount,
    couponCode,
    paymentPlan,
    onlineAmount,
    paymentMethod: "razorpay",
    razorpayOrderId: razorpayOrder.id,
    requestKey,
  });
  if (saved.created && replacesOrder) await cancelReplacedOrder(replacesOrder, cleanCustomer.email);
  return orderResponse(saved.order, razorpay, saved.created ? 201 : 200);
}

/**
 * Creates the order. If a concurrent request with the same requestKey saved its
 * order first, returns that one instead (created: false).
 */
async function saveOrder(input: Parameters<typeof createOrder>[0]) {
  try {
    return { order: await createOrder(input), created: true };
  } catch (error) {
    if (input.requestKey && isUniqueConstraintError(error)) {
      const existing = await getOrderByRequestKey(input.requestKey);
      if (existing) return { order: existing, created: false };
    }
    throw error;
  }
}

/**
 * The checkout response for an order: its tracking code and, while the online
 * payment is still due, what the browser needs to open Razorpay Checkout.
 */
function orderResponse(order: StoreOrder, razorpay: RazorpayConfig | null, status: number) {
  const razorpayOrderId =
    razorpay &&
    order.payment_method === "razorpay" &&
    order.status === "pending_payment" &&
    order.payment_status !== "paid"
      ? order.razorpay_order_id
      : null;
  const payment: RazorpayCheckoutSession | null =
    razorpay && razorpayOrderId
      ? {
          provider: "razorpay",
          keyId: razorpay.keyId,
          razorpayOrderId,
          // The Razorpay order was created for exactly this amount (full total or COD advance).
          amount: order.online_amount * 100,
          currency: "INR",
          trackingCode: order.tracking_code,
          prefill: { name: order.customer.name, email: order.customer.email, contact: order.customer.phone },
        }
      : null;
  return NextResponse.json(
    { tracking_code: order.tracking_code, status: order.status, cod_balance: codBalance(order), payment },
    { status },
  );
}
