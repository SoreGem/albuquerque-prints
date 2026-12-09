import { NextRequest, NextResponse, after } from "next/server";
import { getRazorpayConfig, verifyPaymentSignature } from "@/lib/razorpay";
import { markOrderPaid } from "@/lib/storeDb";
import { getSiteUrl } from "@/lib/email";
import { sendOrderConfirmation } from "@/lib/orderEmails";

/** Called by the checkout page after Razorpay Checkout reports a successful payment. */
export async function POST(request: NextRequest) {
  const razorpay = getRazorpayConfig();
  if (!razorpay) {
    return NextResponse.json({ error: "Online payments are not enabled." }, { status: 503 });
  }
  const body: unknown = await request.json().catch(() => null);
  const fields = body as Record<string, unknown> | null;
  const orderId = fields?.razorpay_order_id;
  const paymentId = fields?.razorpay_payment_id;
  const signature = fields?.razorpay_signature;
  if (typeof orderId !== "string" || typeof paymentId !== "string" || typeof signature !== "string") {
    return NextResponse.json({ error: "Payment details are missing." }, { status: 400 });
  }
  if (!verifyPaymentSignature(razorpay, orderId, paymentId, signature)) {
    return NextResponse.json({ error: "Payment could not be verified." }, { status: 400 });
  }
  const order = await markOrderPaid(orderId, paymentId);
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  if (order.payment_status === "paid") {
    const siteUrl = getSiteUrl(request);
    after(() => sendOrderConfirmation(order, siteUrl));
  }
  return NextResponse.json({ tracking_code: order.tracking_code, payment_status: order.payment_status });
}
