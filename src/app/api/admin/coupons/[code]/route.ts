import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";
import { deleteCoupon, getCoupon, setCouponActive } from "@/lib/storeDb";
import { normalizeCouponCode } from "@/lib/orderPricing";

type Context = { params: Promise<{ code: string }> };

/** Turns a coupon on or off: { isActive: boolean }. */
export async function PATCH(request: NextRequest, context: Context) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const code = normalizeCouponCode((await context.params).code);
  const body = (await request.json().catch(() => null)) as { isActive?: unknown } | null;
  if (typeof body?.isActive !== "boolean") {
    return NextResponse.json({ error: "isActive must be true or false." }, { status: 400 });
  }
  if (!(await setCouponActive(code, body.isActive))) {
    return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  }
  return NextResponse.json(await getCoupon(code));
}

/** Deletes a coupon. Orders that used it keep their code and discount. */
export async function DELETE(request: NextRequest, context: Context) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const code = normalizeCouponCode((await context.params).code);
  if (!(await deleteCoupon(code))) {
    return NextResponse.json({ error: "Coupon not found." }, { status: 404 });
  }
  return NextResponse.json({ deleted: true });
}
