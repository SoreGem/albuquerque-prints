import { createClient, type Client, type Row } from "@libsql/client";
import type { Poster, PosterVariant } from "@/data";
import type {
  OrderItem,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  StoreOrder,
} from "@/types";

export interface PosterRecord {
  id: string;
  title: string;
  slug: string;
  category: Poster["category"];
  element_symbol: string;
  atomic_number: number;
  chemical_code: string;
  purity: string;
  base_price: number;
  description: string;
  image_url: string;
  images: string[];
  variants: PosterVariant[];
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

// Cloudflare Workers must not share I/O objects between requests, so a client is
// created per call there. In Node.js (next dev / scripts) one client is reused.
const isWorkerRuntime =
  typeof navigator !== "undefined" && navigator.userAgent === "Cloudflare-Workers";
const globalForDatabase = globalThis as typeof globalThis & {
  __albuquerqueDatabase?: Client;
};

export function getDatabase(): Client {
  if (!isWorkerRuntime && globalForDatabase.__albuquerqueDatabase) {
    return globalForDatabase.__albuquerqueDatabase;
  }
  const url = process.env.TURSO_DATABASE_URL;
  if (!url) {
    throw new Error("TURSO_DATABASE_URL is not set. See README.md → Environment variables.");
  }
  const client = createClient({ url, authToken: process.env.TURSO_AUTH_TOKEN });
  if (!isWorkerRuntime) globalForDatabase.__albuquerqueDatabase = client;
  return client;
}

export function isUniqueConstraintError(error: unknown) {
  return error instanceof Error && /UNIQUE constraint failed/i.test(error.message);
}

function nullableString(value: Row[string]) {
  return value === null || value === undefined ? null : String(value);
}

function parseImages(value: Row[string], cover: string): string[] {
  try {
    const images = JSON.parse(String(value ?? "[]"));
    if (Array.isArray(images) && images.length > 0) return images.map(String);
  } catch {
    // fall through to the cover image
  }
  return [cover];
}

/** Shape used by the storefront (camelCase, as in src/data/posters.ts). */
export function toStorefrontPoster(poster: PosterRecord): Poster {
  return {
    id: poster.id,
    title: poster.title,
    slug: poster.slug,
    category: poster.category,
    elementSymbol: poster.element_symbol,
    atomicNumber: poster.atomic_number,
    chemicalCode: poster.chemical_code,
    purity: poster.purity,
    basePrice: poster.base_price,
    description: poster.description,
    imageUrl: poster.image_url,
    images: poster.images,
    variants: poster.variants,
  };
}

function mapPoster(row: Row): PosterRecord {
  return {
    id: String(row.id),
    title: String(row.title),
    slug: String(row.slug),
    category: String(row.category) as Poster["category"],
    element_symbol: String(row.element_symbol),
    atomic_number: Number(row.atomic_number),
    chemical_code: String(row.chemical_code),
    purity: String(row.purity),
    base_price: Number(row.base_price),
    description: String(row.description),
    image_url: String(row.image_url),
    images: parseImages(row.images, String(row.image_url)),
    variants: JSON.parse(String(row.variants)) as PosterVariant[],
    is_active: Number(row.is_active) === 1,
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

function mapOrder(row: Row): StoreOrder {
  return {
    id: String(row.id),
    tracking_code: String(row.tracking_code),
    status: String(row.status) as OrderStatus,
    customer: JSON.parse(String(row.customer)) as StoreOrder["customer"],
    items: JSON.parse(String(row.items)) as OrderItem[],
    subtotal: Number(row.subtotal),
    payment_method: String(row.payment_method) as PaymentMethod,
    payment_status: String(row.payment_status) as PaymentStatus,
    razorpay_order_id: nullableString(row.razorpay_order_id),
    razorpay_payment_id: nullableString(row.razorpay_payment_id),
    paid_at: nullableString(row.paid_at),
    courier_name: nullableString(row.courier_name),
    tracking_url: nullableString(row.tracking_url),
    created_at: String(row.created_at),
    updated_at: String(row.updated_at),
  };
}

export async function listPosters(activeOnly = false): Promise<PosterRecord[]> {
  const result = await getDatabase().execute(
    activeOnly
      ? "SELECT * FROM posters WHERE is_active = 1 ORDER BY created_at DESC"
      : "SELECT * FROM posters ORDER BY created_at DESC",
  );
  return result.rows.map(mapPoster);
}

export async function getPosterBySlug(slug: string): Promise<PosterRecord | null> {
  const result = await getDatabase().execute({
    sql: "SELECT * FROM posters WHERE slug = ? AND is_active = 1",
    args: [slug],
  });
  return result.rows[0] ? mapPoster(result.rows[0]) : null;
}

export async function getPosterById(id: string): Promise<PosterRecord | null> {
  const result = await getDatabase().execute({
    sql: "SELECT * FROM posters WHERE id = ?",
    args: [id],
  });
  return result.rows[0] ? mapPoster(result.rows[0]) : null;
}

export async function getPosterForOrder(id: string): Promise<PosterRecord | null> {
  const result = await getDatabase().execute({
    sql: "SELECT * FROM posters WHERE id = ? AND is_active = 1",
    args: [id],
  });
  return result.rows[0] ? mapPoster(result.rows[0]) : null;
}

export async function createPoster(poster: Omit<PosterRecord, "created_at" | "updated_at">) {
  const now = new Date().toISOString();
  await getDatabase().execute({
    sql: `
      INSERT INTO posters (
        id, title, slug, category, element_symbol, atomic_number, chemical_code,
        purity, base_price, description, image_url, images, variants, is_active, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    args: [
      poster.id,
      poster.title,
      poster.slug,
      poster.category,
      poster.element_symbol,
      poster.atomic_number,
      poster.chemical_code,
      poster.purity,
      poster.base_price,
      poster.description,
      poster.image_url,
      JSON.stringify(poster.images),
      JSON.stringify(poster.variants),
      poster.is_active ? 1 : 0,
      now,
      now,
    ],
  });
  return getPosterById(poster.id);
}

export async function updatePoster(
  id: string,
  poster: Omit<PosterRecord, "created_at" | "updated_at">,
) {
  await getDatabase().execute({
    sql: `
      UPDATE posters SET title = ?, slug = ?, category = ?, element_symbol = ?,
        atomic_number = ?, chemical_code = ?, purity = ?, base_price = ?,
        description = ?, image_url = ?, images = ?, variants = ?, is_active = ?, updated_at = ?
      WHERE id = ?
    `,
    args: [
      poster.title,
      poster.slug,
      poster.category,
      poster.element_symbol,
      poster.atomic_number,
      poster.chemical_code,
      poster.purity,
      poster.base_price,
      poster.description,
      poster.image_url,
      JSON.stringify(poster.images),
      JSON.stringify(poster.variants),
      poster.is_active ? 1 : 0,
      new Date().toISOString(),
      id,
    ],
  });
  return getPosterById(id);
}

export async function setPosterActive(id: string, isActive: boolean): Promise<boolean> {
  const result = await getDatabase().execute({
    sql: "UPDATE posters SET is_active = ?, updated_at = ? WHERE id = ?",
    args: [isActive ? 1 : 0, new Date().toISOString(), id],
  });
  return result.rowsAffected > 0;
}

export function deactivatePoster(id: string) {
  return setPosterActive(id, false);
}

export async function listOrders(): Promise<StoreOrder[]> {
  const result = await getDatabase().execute(
    "SELECT * FROM orders ORDER BY created_at DESC",
  );
  return result.rows.map(mapOrder);
}

async function getOrderByTrackingCode(trackingCode: string) {
  const result = await getDatabase().execute({
    sql: "SELECT * FROM orders WHERE tracking_code = ?",
    args: [trackingCode],
  });
  return result.rows[0] ? mapOrder(result.rows[0]) : null;
}

export async function createOrder(input: {
  trackingCode: string;
  customer: StoreOrder["customer"];
  items: OrderItem[];
  subtotal: number;
  paymentMethod: PaymentMethod;
  razorpayOrderId: string | null;
}): Promise<StoreOrder> {
  const now = new Date().toISOString();
  // Online payments start as "pending_payment" and only move to "received"
  // once Razorpay confirms the payment (see markOrderPaid).
  const status: OrderStatus =
    input.paymentMethod === "razorpay" ? "pending_payment" : "received";
  await getDatabase().execute({
    sql: `
      INSERT INTO orders (
        id, tracking_code, status, customer, items, subtotal,
        payment_method, payment_status, razorpay_order_id,
        courier_name, tracking_url, created_at, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'unpaid', ?, NULL, NULL, ?, ?)
    `,
    args: [
      crypto.randomUUID(),
      input.trackingCode,
      status,
      JSON.stringify(input.customer),
      JSON.stringify(input.items),
      input.subtotal,
      input.paymentMethod,
      input.razorpayOrderId,
      now,
      now,
    ],
  });
  const order = await getOrderByTrackingCode(input.trackingCode);
  if (!order) throw new Error("Order creation did not return the saved order.");
  return order;
}

/**
 * Marks the order linked to a Razorpay order as paid. Safe to call more than once
 * (the checkout callback and the webhook may both report the same payment).
 */
export async function markOrderPaid(razorpayOrderId: string, razorpayPaymentId: string) {
  const now = new Date().toISOString();
  await getDatabase().execute({
    sql: `
      UPDATE orders SET
        payment_status = 'paid',
        razorpay_payment_id = ?,
        paid_at = COALESCE(paid_at, ?),
        status = CASE WHEN status = 'pending_payment' THEN 'received' ELSE status END,
        updated_at = ?
      WHERE razorpay_order_id = ? AND payment_status != 'paid'
    `,
    args: [razorpayPaymentId, now, now, razorpayOrderId],
  });
  const result = await getDatabase().execute({
    sql: "SELECT * FROM orders WHERE razorpay_order_id = ?",
    args: [razorpayOrderId],
  });
  return result.rows[0] ? mapOrder(result.rows[0]) : null;
}

export async function markPaymentFailed(razorpayOrderId: string) {
  await getDatabase().execute({
    sql: `
      UPDATE orders SET payment_status = 'failed', updated_at = ?
      WHERE razorpay_order_id = ? AND payment_status = 'unpaid'
    `,
    args: [new Date().toISOString(), razorpayOrderId],
  });
}

export interface RazorpayPaymentSummary {
  paidCount: number;
  paidTotal: number;
  pendingCount: number;
  failedCount: number;
  manualCount: number;
  recent: StoreOrder[];
}

/** Totals and recent orders for the admin Payments page. Amounts are in rupees. */
export async function getRazorpayPaymentSummary(recentLimit = 10): Promise<RazorpayPaymentSummary> {
  const database = getDatabase();
  const [totals, recent] = await Promise.all([
    database.execute(`
      SELECT
        COALESCE(SUM(CASE WHEN payment_method = 'razorpay' AND payment_status = 'paid' THEN 1 ELSE 0 END), 0) AS paid_count,
        COALESCE(SUM(CASE WHEN payment_method = 'razorpay' AND payment_status = 'paid' THEN subtotal ELSE 0 END), 0) AS paid_total,
        COALESCE(SUM(CASE WHEN payment_method = 'razorpay' AND payment_status = 'unpaid' AND status != 'cancelled' THEN 1 ELSE 0 END), 0) AS pending_count,
        COALESCE(SUM(CASE WHEN payment_method = 'razorpay' AND payment_status = 'failed' THEN 1 ELSE 0 END), 0) AS failed_count,
        COALESCE(SUM(CASE WHEN payment_method = 'manual' THEN 1 ELSE 0 END), 0) AS manual_count
      FROM orders
    `),
    database.execute({
      sql: "SELECT * FROM orders WHERE payment_method = 'razorpay' ORDER BY created_at DESC LIMIT ?",
      args: [recentLimit],
    }),
  ]);
  const row = totals.rows[0];
  return {
    paidCount: Number(row?.paid_count ?? 0),
    paidTotal: Number(row?.paid_total ?? 0),
    pendingCount: Number(row?.pending_count ?? 0),
    failedCount: Number(row?.failed_count ?? 0),
    manualCount: Number(row?.manual_count ?? 0),
    recent: recent.rows.map(mapOrder),
  };
}

export interface WebhookActivity {
  event: string;
  at: string;
}

const WEBHOOK_ACCEPTED_KEY = "razorpay_webhook_last_accepted";
const WEBHOOK_REJECTED_KEY = "razorpay_webhook_last_rejected";

/**
 * Remembers the latest webhook call so the admin Payments page can show whether
 * Razorpay is reaching the site. "rejected" means the signature did not match,
 * which usually means RAZORPAY_WEBHOOK_SECRET differs from the Razorpay dashboard.
 */
export async function recordWebhookActivity(outcome: "accepted" | "rejected", event: string) {
  const now = new Date().toISOString();
  await getDatabase().execute({
    sql: `
      INSERT INTO admin_settings (key, value, updated_at) VALUES (?, ?, ?)
      ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at
    `,
    args: [
      outcome === "accepted" ? WEBHOOK_ACCEPTED_KEY : WEBHOOK_REJECTED_KEY,
      JSON.stringify({ event, at: now } satisfies WebhookActivity),
      now,
    ],
  });
}

export async function getWebhookActivity(): Promise<{
  accepted: WebhookActivity | null;
  rejected: WebhookActivity | null;
}> {
  const result = await getDatabase().execute({
    sql: "SELECT key, value FROM admin_settings WHERE key IN (?, ?)",
    args: [WEBHOOK_ACCEPTED_KEY, WEBHOOK_REJECTED_KEY],
  });
  const read = (key: string): WebhookActivity | null => {
    const row = result.rows.find((candidate) => candidate.key === key);
    if (!row) return null;
    try {
      return JSON.parse(String(row.value)) as WebhookActivity;
    } catch {
      return null;
    }
  };
  return { accepted: read(WEBHOOK_ACCEPTED_KEY), rejected: read(WEBHOOK_REJECTED_KEY) };
}

export async function getPendingPayment(trackingCode: string) {
  const order = await getOrderByTrackingCode(trackingCode);
  if (
    !order ||
    order.payment_method !== "razorpay" ||
    order.payment_status === "paid" ||
    order.status !== "pending_payment" ||
    !order.razorpay_order_id
  ) {
    return null;
  }
  return order;
}

export async function updateOrder(
  trackingCode: string,
  status: OrderStatus,
  courierName: string | null,
  trackingUrl: string | null,
): Promise<StoreOrder | null> {
  await getDatabase().execute({
    sql: `
      UPDATE orders SET status = ?, courier_name = ?, tracking_url = ?, updated_at = ?
      WHERE tracking_code = ?
    `,
    args: [status, courierName, trackingUrl, new Date().toISOString(), trackingCode],
  });
  return getOrderByTrackingCode(trackingCode);
}

export async function getOrderForTracking(trackingCode: string) {
  const order = await getOrderByTrackingCode(trackingCode);
  if (!order) return null;
  return {
    tracking_code: order.tracking_code,
    status: order.status,
    payment_method: order.payment_method,
    payment_status: order.payment_status,
    items: order.items,
    subtotal: order.subtotal,
    courier_name: order.courier_name,
    tracking_url: order.tracking_url,
    created_at: order.created_at,
    updated_at: order.updated_at,
  };
}
