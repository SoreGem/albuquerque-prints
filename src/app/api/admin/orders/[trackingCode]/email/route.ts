import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";
import { getOrderByTrackingCode } from "@/lib/storeDb";
import { getSiteUrl } from "@/lib/email";
import { sendOrderConfirmation } from "@/lib/orderEmails";

const MESSAGES = {
  sent: "Confirmation email sent.",
  failed: "The email could not be sent. Check the email settings and the server log, then try again.",
  already_sent: "An email for this order is being sent right now. Try again in a few minutes.",
  not_confirmed: "This order is not confirmed yet (payment pending, failed or cancelled), so no confirmation is sent.",
  not_configured: "Email is not set up: add SMTP_USER and SMTP_PASSWORD (Gmail), or RESEND_API_KEY and EMAIL_FROM.",
} as const;

/** Admin: send (or re-send) an order's confirmation email, e.g. after a failure or for a customer who lost it. */
export async function POST(request: NextRequest, context: { params: Promise<{ trackingCode: string }> }) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const { trackingCode } = await context.params;
  const order = await getOrderByTrackingCode(trackingCode.trim().toUpperCase());
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });

  const result = await sendOrderConfirmation(order, getSiteUrl(request), { force: true });
  if (result === "sent") return NextResponse.json({ result, message: MESSAGES.sent });
  const status = result === "failed" ? 502 : result === "not_configured" ? 503 : 409;
  return NextResponse.json({ result, error: MESSAGES[result] }, { status });
}
