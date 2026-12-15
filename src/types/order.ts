export type OrderStatus =
  | "pending_payment"
  | "received"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled";

export const ORDER_STATUSES: OrderStatus[] = [
  "pending_payment",
  "received",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
];

/** "razorpay" = paid online; "manual" = placed while online payments were disabled. */
export type PaymentMethod = "razorpay" | "manual";
export type PaymentStatus = "unpaid" | "paid" | "failed";
/**
 * "prepaid" = the whole total is paid online.
 * "cod" = a fixed advance (COD_ADVANCE) is paid online and the rest in cash on delivery.
 * For COD orders, payment_status describes the advance.
 */
export type PaymentPlan = "prepaid" | "cod";

export interface OrderItem {
  posterId: string;
  title: string;
  slug: string;
  imageUrl: string;
  chemicalCode: string;
  size: "A4" | "A3" | "A2";
  /** Front cover ("Glass" | "Fiber"). Orders placed before covers existed hold a frame name. */
  frame: string;
  unitPrice: number;
  quantity: number;
}

export interface CustomerDetails {
  name: string;
  email: string;
  phone: string;
  /** Street address / house number. */
  address: string;
  /** Apartment / area / locality. Optional; missing on older orders. */
  locality?: string;
  city: string;
  /** Required for new orders; missing on orders placed before it was asked. */
  state?: string;
  postalCode: string;
}

export interface StoreOrder {
  id: string;
  tracking_code: string;
  status: OrderStatus;
  customer: CustomerDetails;
  items: OrderItem[];
  /** Sum of the items, before any coupon discount. */
  subtotal: number;
  /** Coupon discount in rupees (0 when no coupon was used). */
  discount: number;
  coupon_code: string | null;
  payment_plan: PaymentPlan;
  /** Rupees charged through Razorpay: the full total, or the COD advance. */
  online_amount: number;
  payment_method: PaymentMethod;
  payment_status: PaymentStatus;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  paid_at: string | null;
  courier_name: string | null;
  tracking_url: string | null;
  created_at: string;
  updated_at: string;
}

export type ConfirmationEmailStatus = "sending" | "sent" | "failed";

/** An order as the admin sees it, with its confirmation email's delivery state (null = never attempted). */
export interface AdminOrder extends StoreOrder {
  confirmation_email: {
    status: ConfirmationEmailStatus;
    attempts: number;
    last_error: string | null;
    updated_at: string | null;
  } | null;
}

/** Sent to the browser so it can open Razorpay Checkout. Contains no secrets. */
export interface RazorpayCheckoutSession {
  provider: "razorpay";
  keyId: string;
  razorpayOrderId: string;
  amount: number; // in paise
  currency: "INR";
  trackingCode: string;
  prefill: { name: string; email: string; contact: string };
}
