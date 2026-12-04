import { NextRequest, NextResponse } from "next/server";
import { getRazorpayConfig } from "@/lib/razorpay";
import { getPendingPayment } from "@/lib/storeDb";
import type { RazorpayCheckoutSession } from "@/types";

/** Re-opens Razorpay Checkout for an order whose payment was not completed. */
export async function POST(request: NextRequest) {
  const razorpay = getRazorpayConfig();
  if (!razorpay) {
    return NextResponse.json({ error: "Online payments are not enabled." }, { status: 503 });
  }
  const body = (await request.json().catch(() => null)) as { trackingCode?: unknown } | null;
  if (typeof body?.trackingCode !== "string") {
    return NextResponse.json({ error: "Tracking code is required." }, { status: 400 });
  }
  const order = await getPendingPayment(body.trackingCode.trim().toUpperCase());
  if (!order?.razorpay_order_id) {
    return NextResponse.json({ error: "This order has no payment pending." }, { status: 404 });
  }
  const payment: RazorpayCheckoutSession = {
    provider: "razorpay",
    keyId: razorpay.keyId,
    razorpayOrderId: order.razorpay_order_id,
    amount: order.subtotal * 100,
    currency: "INR",
    trackingCode: order.tracking_code,
    prefill: {
      name: order.customer.name,
      email: order.customer.email,
      contact: order.customer.phone,
    },
  };
  return NextResponse.json({ payment });
}
