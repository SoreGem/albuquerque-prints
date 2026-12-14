import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";
import { createCoupon, getCoupon, isUniqueConstraintError, listCoupons } from "@/lib/storeDb";
import { normalizeCouponCode } from "@/lib/orderPricing";

export async function GET(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return NextResponse.json(await listCoupons());
}

function optionalPositiveInteger(value: unknown): number | null | undefined {
  if (value === null || value === undefined || value === "") return null;
  const number = Number(value);
  return Number.isSafeInteger(number) && number > 0 ? number : undefined;
}

export async function POST(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  const invalid = (error: string) => NextResponse.json({ error }, { status: 400 });

  const code = typeof body?.code === "string" ? normalizeCouponCode(body.code) : "";
  if (!/^[A-Z0-9_-]{3,30}$/.test(code)) {
    return invalid("Code must be 3–30 letters, numbers, - or _.");
  }
  const kind = body?.kind === "flat" ? "flat" : body?.kind === "percent" ? "percent" : null;
  if (!kind) return invalid("Choose a percent or flat discount.");
  const value = Number(body?.value);
  if (!Number.isSafeInteger(value) || value <= 0 || (kind === "percent" && value > 100)) {
    return invalid(kind === "percent" ? "Percent must be a whole number from 1 to 100." : "Amount must be a whole number of rupees.");
  }
  const minOrder = body?.minOrder === "" || body?.minOrder === undefined ? 0 : Number(body.minOrder);
  if (!Number.isSafeInteger(minOrder) || minOrder < 0) return invalid("Minimum order must be 0 or more.");
  const maxDiscount = kind === "percent" ? optionalPositiveInteger(body?.maxDiscount) : null;
  if (maxDiscount === undefined) return invalid("Maximum discount must be a positive whole number.");
  const usageLimit = optionalPositiveInteger(body?.usageLimit);
  if (usageLimit === undefined) return invalid("Usage limit must be a positive whole number.");

  let expiresAt: string | null = null;
  if (typeof body?.expiresAt === "string" && body.expiresAt) {
    // A date from the form (YYYY-MM-DD) means "valid until the end of that day" in India.
    const expiry = new Date(`${body.expiresAt}T23:59:59+05:30`);
    if (Number.isNaN(expiry.getTime())) return invalid("Expiry date is invalid.");
    expiresAt = expiry.toISOString();
  }

  try {
    const coupon = await createCoupon({
      code,
      kind,
      value,
      min_order: minOrder,
      max_discount: maxDiscount,
      expires_at: expiresAt,
      usage_limit: usageLimit,
    });
    return NextResponse.json(coupon, { status: 201 });
  } catch (error) {
    if (isUniqueConstraintError(error) || (await getCoupon(code))) {
      return invalid(`A coupon called ${code} already exists.`);
    }
    throw error;
  }
}
