import { STORE_DETAILS } from "@/constants";
import type { StoreOrder } from "@/types";
import { emailLayout, escapeHtml, getEmailConfig, getOfficialEmail, sendEmail } from "@/lib/email";
import { getDatabase } from "@/lib/storeDb";
import { codBalance, orderTotal } from "@/lib/orderPricing";
import { formatAddress } from "@/lib/customerValidation";
import { formatCover } from "@/lib/posters";

function formatRupees(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

// Emails are read in India; the server runs in UTC.
const orderDateFormat = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Asia/Kolkata",
});

/** How the order is being paid, in the customer's words. */
function describePayment(order: StoreOrder) {
  const cashDue = codBalance(order);
  if (order.payment_method === "manual") {
    return { method: "Arranged with the store", status: "Pending: we will contact you to arrange payment" };
  }
  if (order.payment_plan === "cod") {
    return {
      method: `Cash on delivery (${formatRupees(order.online_amount)} advance paid online)`,
      status:
        order.payment_status === "paid"
          ? `Advance paid · ${formatRupees(cashDue)} to pay on delivery`
          : "Advance not yet paid",
    };
  }
  return {
    method: "Paid online (UPI / card / net banking)",
    status: order.payment_status === "paid" ? "Paid" : "Not yet paid",
  };
}

export function buildOrderConfirmationEmail(order: StoreOrder, siteUrl: string) {
  const trackingLink = `${siteUrl}/track/${encodeURIComponent(order.tracking_code)}`;
  const total = orderTotal(order);
  const cashDue = codBalance(order);
  const payment = describePayment(order);
  const orderDate = orderDateFormat.format(new Date(order.created_at));
  const address = formatAddress(order.customer);
  const subject = `Order confirmed: ${order.tracking_code}`;

  const cell = "padding:8px 0;border-bottom:1px solid #e4e4e7;font-size:14px;";
  const itemRowsHtml = order.items
    .map(
      (item) => `<tr>
        <td style="${cell}">
          ${escapeHtml(item.title)}<br>
          <span style="color:#71717a;font-size:12px;">${escapeHtml(item.size)} · ${escapeHtml(formatCover(item.frame))} · ${item.quantity} × ${formatRupees(item.unitPrice)}</span>
        </td>
        <td align="right" style="${cell}white-space:nowrap;vertical-align:top;">${formatRupees(item.unitPrice * item.quantity)}</td>
      </tr>`,
    )
    .join("");

  const summaryRow = (label: string, value: string, style = "") =>
    `<tr>
      <td style="padding:4px 0;font-size:14px;${style}">${escapeHtml(label)}</td>
      <td align="right" style="padding:4px 0;font-size:14px;white-space:nowrap;${style}">${escapeHtml(value)}</td>
    </tr>`;

  const detailRow = (label: string, valueHtml: string) =>
    `<tr>
      <td style="padding:4px 12px 4px 0;font-size:13px;color:#71717a;vertical-align:top;white-space:nowrap;">${escapeHtml(label)}</td>
      <td style="padding:4px 0;font-size:13px;">${valueHtml}</td>
    </tr>`;

  const intro =
    order.payment_method === "manual"
      ? "we have received your order. We will contact you shortly to arrange payment."
      : order.payment_plan === "cod"
        ? `we have received your order and your ${formatRupees(order.online_amount)} advance. Please keep ${formatRupees(cashDue)} ready to pay in cash on delivery.`
        : "we have received your order and your payment.";

  const html = emailLayout(
    "Order confirmed",
    `<p style="margin:0 0 16px;font-size:14px;line-height:1.5;">
      Hi ${escapeHtml(order.customer.name)}, ${escapeHtml(intro)}
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:#fafafa;border:1px solid #e4e4e7;">
      <tr><td style="padding:16px;">
        <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;">Order / tracking ID</p>
        <p style="margin:0 0 4px;font-size:22px;font-weight:bold;font-family:'Courier New',monospace;letter-spacing:1px;">${escapeHtml(order.tracking_code)}</p>
        <p style="margin:0 0 14px;font-size:12px;color:#71717a;">Placed on ${escapeHtml(orderDate)}</p>
        <a href="${escapeHtml(trackingLink)}" style="display:inline-block;background:#facc15;color:#0a0a0a;padding:12px 22px;font-weight:bold;font-size:14px;text-decoration:none;">Track your order</a>
        <p style="margin:12px 0 0;font-size:12px;color:#71717a;line-height:1.5;">
          Keep this email: the button works on any device, no account needed.
        </p>
      </td></tr>
    </table>

    <h2 style="margin:0 0 8px;font-size:15px;">Items</h2>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${itemRowsHtml}
    </table>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 20px;">
      ${summaryRow("Subtotal", formatRupees(order.subtotal))}
      ${summaryRow("Shipping", "Free")}
      ${order.discount > 0 ? summaryRow(`Discount${order.coupon_code ? ` (${order.coupon_code})` : ""}`, `−${formatRupees(order.discount)}`, "color:#059669;") : ""}
      ${summaryRow("Total", formatRupees(total), "font-weight:bold;font-size:16px;border-top:1px solid #e4e4e7;padding-top:10px;")}
      ${order.payment_plan === "cod" && order.payment_method !== "manual" ? summaryRow("Advance paid", formatRupees(order.online_amount), "color:#71717a;font-size:13px;") + summaryRow("To pay on delivery", formatRupees(cashDue), "font-weight:bold;") : ""}
    </table>

    <h2 style="margin:0 0 8px;font-size:15px;">Payment and delivery</h2>
    <table role="presentation" cellpadding="0" cellspacing="0">
      ${detailRow("Payment method", escapeHtml(payment.method))}
      ${detailRow("Payment status", escapeHtml(payment.status))}
      ${detailRow("Deliver to", `${escapeHtml(order.customer.name)}<br>${escapeHtml(address)}<br>Phone: ${escapeHtml(order.customer.phone)}`)}
    </table>

    <p style="margin:20px 0 0;font-size:12px;color:#71717a;line-height:1.5;">
      Questions? Reply to this email${STORE_DETAILS.phoneDisplay ? ` or call ${escapeHtml(STORE_DETAILS.phoneDisplay)}` : ""} and mention your order ID.<br>
      If the button does not work, open this link: <a href="${escapeHtml(trackingLink)}" style="color:#71717a;">${escapeHtml(trackingLink)}</a>
    </p>`,
  );

  const text = [
    `Hi ${order.customer.name},`,
    "",
    `Thank you for your order at ${STORE_DETAILS.brandName}: ${intro}`,
    "",
    `Order / tracking ID: ${order.tracking_code}`,
    `Placed on: ${orderDate}`,
    `Track your order (works on any device): ${trackingLink}`,
    "",
    "Items:",
    ...order.items.map(
      (item) =>
        `- ${item.title} (${item.size} / ${formatCover(item.frame)}): ${item.quantity} x ${formatRupees(item.unitPrice)} = ${formatRupees(item.unitPrice * item.quantity)}`,
    ),
    "",
    `Subtotal: ${formatRupees(order.subtotal)}`,
    "Shipping: Free",
    ...(order.discount > 0 ? [`Discount${order.coupon_code ? ` (${order.coupon_code})` : ""}: -${formatRupees(order.discount)}`] : []),
    `Total: ${formatRupees(total)}`,
    ...(order.payment_plan === "cod" && order.payment_method !== "manual"
      ? [`Advance paid: ${formatRupees(order.online_amount)}`, `To pay on delivery: ${formatRupees(cashDue)}`]
      : []),
    "",
    `Payment method: ${payment.method}`,
    `Payment status: ${payment.status}`,
    `Deliver to: ${order.customer.name}, ${address}. Phone: ${order.customer.phone}`,
  ].join("\n");

  return { subject, html, text };
}

/**
 * Should a confirmation go out now? Payments that are pending or failed never
 * get one: only manual orders (nothing to pay online) and paid Razorpay orders.
 */
export function isOrderConfirmed(order: StoreOrder) {
  if (order.status === "cancelled") return false;
  return order.payment_method === "manual" || order.payment_status === "paid";
}

// A claim stuck in "sending" this long (e.g. the worker stopped mid-send) may be taken over.
const STALE_SENDING_MS = 10 * 60 * 1000;

/**
 * Takes the right to send this order's email, so the verify call, webhook retries
 * and repeated requests cannot send it twice. A failed (or stale) attempt can be
 * claimed again; with `force` (admin "Resend"), a sent email can be too.
 */
async function claimConfirmationEmail(trackingCode: string, force: boolean) {
  const db = getDatabase();
  const now = new Date();
  const nowIso = now.toISOString();
  const inserted = await db.execute({
    sql: `INSERT OR IGNORE INTO order_emails (tracking_code, sent_at, status, attempts, updated_at)
          VALUES (?, ?, 'sending', 1, ?)`,
    args: [trackingCode, nowIso, nowIso],
  });
  if (inserted.rowsAffected > 0) return true;
  const staleBefore = new Date(now.getTime() - STALE_SENDING_MS).toISOString();
  const reclaimed = await db.execute({
    sql: `UPDATE order_emails SET status = 'sending', attempts = attempts + 1, sent_at = ?, updated_at = ?
          WHERE tracking_code = ?
            AND (status = 'failed'
              OR (status = 'sending' AND COALESCE(updated_at, sent_at) < ?)
              OR (? = 1 AND status = 'sent'))`,
    args: [nowIso, nowIso, trackingCode, staleBefore, force ? 1 : 0],
  });
  return reclaimed.rowsAffected > 0;
}

async function recordEmailResult(trackingCode: string, error: unknown) {
  await getDatabase().execute({
    sql: "UPDATE order_emails SET status = ?, last_error = ?, updated_at = ? WHERE tracking_code = ?",
    args: [
      error ? "failed" : "sent",
      error ? (error instanceof Error ? error.message : String(error)).slice(0, 500) : null,
      new Date().toISOString(),
      trackingCode,
    ],
  });
}

export type ConfirmationEmailResult = "sent" | "failed" | "already_sent" | "not_confirmed" | "not_configured";

/**
 * Emails the customer their order confirmation and tracking link, at most once
 * per order (unless `force`). Never throws: a failed email must not fail the
 * order or the payment callback. Failures are recorded and retried by the next
 * trigger (verify call or webhook) or from Admin → Orders.
 */
export async function sendOrderConfirmation(
  order: StoreOrder,
  siteUrl: string,
  options: { force?: boolean } = {},
): Promise<ConfirmationEmailResult> {
  if (!isOrderConfirmed(order)) return "not_confirmed";
  if (!getEmailConfig()) {
    console.warn(`Order ${order.tracking_code}: confirmation email skipped (email not set up: SMTP_USER / SMTP_PASSWORD or RESEND_API_KEY / EMAIL_FROM).`);
    return "not_configured";
  }
  let claimed = false;
  try {
    claimed = await claimConfirmationEmail(order.tracking_code, Boolean(options.force));
    if (!claimed) return "already_sent";
    const { subject, html, text } = buildOrderConfirmationEmail(order, siteUrl);
    await sendEmail({
      to: order.customer.email,
      subject,
      html,
      text,
      replyTo: getOfficialEmail() ?? undefined,
    });
  } catch (error) {
    console.error(`Order ${order.tracking_code}: confirmation email failed.`, error);
    if (claimed) await recordEmailResult(order.tracking_code, error).catch(() => undefined);
    return "failed";
  }
  // Sent. If saving that fails, the row stays "sending" and only becomes retryable
  // after STALE_SENDING_MS, which is better than risking a duplicate right away.
  await recordEmailResult(order.tracking_code, null).catch((error) =>
    console.error(`Order ${order.tracking_code}: email sent but its status was not saved.`, error),
  );
  return "sent";
}
