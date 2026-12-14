import { NextRequest, NextResponse } from "next/server";
import { getCoupon } from "@/lib/storeDb";
import { applyCoupon, normalizeCouponCode } from "@/lib/orderPricing";

/**
 * Public: previews a coupon on the checkout page. The order API applies the
 * coupon again to the real cart total, so the subtotal sent here is only a preview.
 */
export async function POST(request: NextRequest) {
  const body = (await request.json().catch(() => null)) as { code?: unknown; subtotal?: unknown } | null;
  if (typeof body?.code !== "string" || !body.code.trim()) {
    return NextResponse.json({ error: "Enter a coupon code." }, { status: 400 });
  }
  const subtotal = Number(body.subtotal);
  if (!Number.isSafeInteger(subtotal) || subtotal <= 0) {
    return NextResponse.json({ error: "Your cart is empty." }, { status: 400 });
  }
  const result = applyCoupon(await getCoupon(normalizeCouponCode(body.code).slice(0, 40)), subtotal);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ code: result.code, discount: result.discount, description: result.description });
}
