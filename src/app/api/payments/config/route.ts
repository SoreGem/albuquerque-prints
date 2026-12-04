import { NextResponse } from "next/server";
import { getRazorpayConfig } from "@/lib/razorpay";

/** Public: tells the checkout page whether online payment is available. */
export async function GET() {
  const razorpay = getRazorpayConfig();
  return NextResponse.json({
    onlinePayments: Boolean(razorpay),
    mode: razorpay?.mode ?? null,
  });
}
