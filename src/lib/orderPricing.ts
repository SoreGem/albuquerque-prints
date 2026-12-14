import type { StoreOrder } from "@/types";

/**
 * Cash on delivery: the customer pays this much online when ordering and the
 * rest in cash on delivery. It is kept if they refuse the parcel.
 */
export const COD_ADVANCE = 100;

/** COD is only offered when something is left to pay on delivery. */
export function isCodAvailable(total: number) {
  return total > COD_ADVANCE;
}

export type CouponKind = "percent" | "flat";

export interface Coupon {
  code: string;
  kind: CouponKind;
  /** Percent (1–100) or rupees off, depending on kind. */
  value: number;
  /** Smallest order subtotal (rupees) the coupon works on; 0 = any. */
  min_order: number;
  /** Cap on a percent discount in rupees; null = no cap. */
  max_discount: number | null;
  expires_at: string | null;
  usage_limit: number | null;
  times_used: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export type CouponResult =
  | { ok: true; discount: number; code: string; description: string }
  | { ok: false; error: string };

/** Normalises what a customer typed: "save10 " → "SAVE10". */
export function normalizeCouponCode(code: string) {
  return code.trim().toUpperCase();
}

export function describeCoupon(coupon: Pick<Coupon, "kind" | "value" | "max_discount">) {
  if (coupon.kind === "flat") return `₹${coupon.value} off`;
  return coupon.max_discount ? `${coupon.value}% off (up to ₹${coupon.max_discount})` : `${coupon.value}% off`;
}

/**
 * Works out the discount a coupon gives on a subtotal, or why it cannot be used.
 * The order total never drops below ₹1, because Razorpay cannot charge ₹0.
 */
export function applyCoupon(coupon: Coupon | null, subtotal: number, now = new Date()): CouponResult {
  if (!coupon || !coupon.is_active) return { ok: false, error: "This coupon code is not valid." };
  if (coupon.expires_at && new Date(coupon.expires_at) < now) {
    return { ok: false, error: "This coupon has expired." };
  }
  if (coupon.usage_limit !== null && coupon.times_used >= coupon.usage_limit) {
    return { ok: false, error: "This coupon has reached its usage limit." };
  }
  if (subtotal < coupon.min_order) {
    return { ok: false, error: `This coupon needs an order of at least ₹${coupon.min_order}.` };
  }
  let discount =
    coupon.kind === "flat" ? coupon.value : Math.floor((subtotal * coupon.value) / 100);
  if (coupon.kind === "percent" && coupon.max_discount !== null) discount = Math.min(discount, coupon.max_discount);
  discount = Math.max(0, Math.min(discount, subtotal - 1));
  return { ok: true, discount, code: coupon.code, description: describeCoupon(coupon) };
}

/** What the customer pays in total, after the coupon. */
export function orderTotal(order: Pick<StoreOrder, "subtotal" | "discount">) {
  return order.subtotal - order.discount;
}

/** Cash still to collect on delivery (0 for prepaid orders). */
export function codBalance(order: Pick<StoreOrder, "subtotal" | "discount" | "payment_plan" | "online_amount">) {
  return order.payment_plan === "cod" ? Math.max(0, orderTotal(order) - order.online_amount) : 0;
}
