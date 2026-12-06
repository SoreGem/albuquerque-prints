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
  address: string;
  city: string;
  postalCode: string;
}

export interface StoreOrder {
  id: string;
  tracking_code: string;
  status: OrderStatus;
  customer: CustomerDetails;
  items: OrderItem[];
  subtotal: number;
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
