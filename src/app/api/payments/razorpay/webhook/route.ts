import { NextRequest, NextResponse, after } from "next/server";
import { getRazorpayConfig, verifyWebhookSignature } from "@/lib/razorpay";
import { markOrderPaid, markPaymentFailed, recordWebhookActivity } from "@/lib/storeDb";
import { getSiteUrl } from "@/lib/email";
import { sendOrderConfirmation } from "@/lib/orderEmails";

interface RazorpayWebhookEvent {
  event?: string;
  payload?: {
    payment?: { entity?: { id?: string; order_id?: string } };
    order?: { entity?: { id?: string } };
  };
}

/**
 * Razorpay → server notification. Confirms payments even when the customer closes
 * the browser before the checkout page could call /verify.
 * Configure in Razorpay Dashboard → Webhooks with events: payment.captured, order.paid, payment.failed.
 */
export async function POST(request: NextRequest) {
  const razorpay = getRazorpayConfig();
  if (!razorpay?.webhookSecret) {
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 503 });
  }
  const rawBody = await request.text();
  const signature = request.headers.get("x-razorpay-signature") ?? "";
  if (!signature || !verifyWebhookSignature(razorpay.webhookSecret, rawBody, signature)) {
    // Recorded so the admin Payments page can flag a webhook secret mismatch.
    // The unverified body is not trusted, so its event name is not stored.
    after(() => recordWebhookActivity("rejected", "invalid signature").catch(() => {}));
    return NextResponse.json({ error: "Invalid signature." }, { status: 400 });
  }

  const event = JSON.parse(rawBody) as RazorpayWebhookEvent;
  after(() => recordWebhookActivity("accepted", event.event ?? "unknown").catch(() => {}));
  const payment = event.payload?.payment?.entity;
  const orderId = event.payload?.order?.entity?.id ?? payment?.order_id;

  if ((event.event === "payment.captured" || event.event === "order.paid") && orderId && payment?.id) {
    const order = await markOrderPaid(orderId, payment.id);
    if (order?.payment_status === "paid") {
      // Covers customers who closed the browser before /verify ran; sent at most once.
      const siteUrl = getSiteUrl(request);
      after(() => sendOrderConfirmation(order, siteUrl));
    }
  } else if (event.event === "payment.failed" && orderId) {
    await markPaymentFailed(orderId);
  }
  // Always acknowledge verified events so Razorpay does not keep retrying.
  return NextResponse.json({ received: true });
}
