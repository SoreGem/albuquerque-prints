import { STORE_DETAILS } from "@/constants";
import type { StoreOrder } from "@/types";
import { emailLayout, escapeHtml, getEmailConfig, getOfficialEmail, sendEmail } from "@/lib/email";
import { getDatabase } from "@/lib/storeDb";
import { codBalance, orderTotal } from "@/lib/orderPricing";

function formatRupees(amount: number) {
  return `₹${amount.toLocaleString("en-IN")}`;
}

export function buildOrderConfirmationEmail(order: StoreOrder, siteUrl: string) {
  const trackingLink = `${siteUrl}/track/${encodeURIComponent(order.tracking_code)}`;
  const manualPayment = order.payment_method === "manual";
  const cashDue = codBalance(order);
  const total = orderTotal(order);
  const paymentNote = manualPayment
    ? "We will contact you shortly to arrange payment."
    : order.payment_plan === "cod"
      ? `Your ${formatRupees(order.online_amount)} advance has been received (non-refundable). Please keep ${formatRupees(cashDue)} ready to pay in cash on delivery.`
      : "Your payment has been received.";
  const discountRowHtml =
    order.discount > 0
      ? `<tr>
        <td style="padding:8px 0;font-size:14px;color:#059669;">Coupon${order.coupon_code ? ` (${escapeHtml(order.coupon_code)})` : ""}</td>
        <td align="right" style="padding:8px 0;font-size:14px;color:#059669;">−${formatRupees(order.discount)}</td>
      </tr>`
      : "";
  const codRowsHtml =
    order.payment_plan === "cod" && !manualPayment
      ? `<tr>
        <td style="padding:4px 0;font-size:13px;color:#71717a;">Advance paid</td>
        <td align="right" style="padding:4px 0;font-size:13px;color:#71717a;">${formatRupees(order.online_amount)}</td>
      </tr>
      <tr>
        <td style="padding:4px 0;font-size:14px;font-weight:bold;">To pay on delivery</td>
        <td align="right" style="padding:4px 0;font-size:14px;font-weight:bold;">${formatRupees(cashDue)}</td>
      </tr>`
      : "";
  const subject = `Order confirmed: ${order.tracking_code}`;

  const itemRowsHtml = order.items
    .map(
      (item) => `<tr>
        <td style="padding:8px 0;border-bottom:1px solid #e4e4e7;font-size:14px;">
          ${item.quantity} × ${escapeHtml(item.title)}<br>
          <span style="color:#71717a;font-size:12px;">${escapeHtml(item.size)} / ${escapeHtml(item.frame)}</span>
        </td>
        <td align="right" style="padding:8px 0;border-bottom:1px solid #e4e4e7;font-size:14px;white-space:nowrap;">
          ${formatRupees(item.unitPrice * item.quantity)}
        </td>
      </tr>`,
    )
    .join("");

  const html = emailLayout(
    "Thank you for your order",
    `<p style="margin:0 0 16px;font-size:14px;line-height:1.5;">
      Hi ${escapeHtml(order.customer.name)}, we have received your order. ${escapeHtml(paymentNote)}
    </p>
    <p style="margin:0 0 4px;font-size:12px;color:#71717a;text-transform:uppercase;">Tracking ID</p>
    <p style="margin:0 0 16px;font-size:20px;font-weight:bold;font-family:'Courier New',monospace;">${escapeHtml(order.tracking_code)}</p>
    <p style="margin:0 0 24px;">
      <a href="${escapeHtml(trackingLink)}" style="display:inline-block;background:#facc15;color:#0a0a0a;padding:12px 20px;font-weight:bold;font-size:14px;text-decoration:none;">Track your order</a>
    </p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
      ${itemRowsHtml}
      ${discountRowHtml}
      <tr>
        <td style="padding:12px 0;font-size:14px;font-weight:bold;">Total</td>
        <td align="right" style="padding:12px 0;font-size:14px;font-weight:bold;">${formatRupees(total)}</td>
      </tr>
      ${codRowsHtml}
    </table>
    <p style="margin:16px 0 0;font-size:12px;color:#71717a;line-height:1.5;">
      Shipping to: ${escapeHtml(order.customer.address)}, ${escapeHtml(order.customer.city)} ${escapeHtml(order.customer.postalCode)}<br>
      If the button does not work, open this link: <a href="${escapeHtml(trackingLink)}" style="color:#71717a;">${escapeHtml(trackingLink)}</a>
    </p>`,
  );

  const text = [
    `Hi ${order.customer.name},`,
    "",
    `Thank you for your order at ${STORE_DETAILS.brandName}. ${paymentNote}`,
    "",
    `Tracking ID: ${order.tracking_code}`,
    `Track your order: ${trackingLink}`,
    "",
    ...order.items.map(
      (item) => `${item.quantity} x ${item.title} (${item.size} / ${item.frame}): ${formatRupees(item.unitPrice * item.quantity)}`,
    ),
    ...(order.discount > 0 ? [`Coupon${order.coupon_code ? ` (${order.coupon_code})` : ""}: -${formatRupees(order.discount)}`] : []),
    `Total: ${formatRupees(total)}`,
    ...(order.payment_plan === "cod" && !manualPayment
      ? [`Advance paid: ${formatRupees(order.online_amount)}`, `To pay on delivery: ${formatRupees(cashDue)}`]
      : []),
    "",
    `Shipping to: ${order.customer.address}, ${order.customer.city} ${order.customer.postalCode}`,
  ].join("\n");

  return { subject, html, text };
}

/**
 * Emails the customer their tracking ID and tracking link, at most once per order.
 * Never throws: a failed email must not fail the order or the payment callback.
 */
export async function sendOrderConfirmation(order: StoreOrder, siteUrl: string): Promise<void> {
  if (!getEmailConfig()) {
    console.warn(`Order ${order.tracking_code}: confirmation email skipped (RESEND_API_KEY / EMAIL_FROM not set).`);
    return;
  }
  const db = getDatabase();
  let claimed = false;
  try {
    // Claim the email first so a concurrent verify call and webhook send it only once.
    const claim = await db.execute({
      sql: "INSERT OR IGNORE INTO order_emails (tracking_code, sent_at) VALUES (?, ?)",
      args: [order.tracking_code, new Date().toISOString()],
    });
    if (claim.rowsAffected === 0) return;
    claimed = true;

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
    if (claimed) {
      // Release the claim so a later call (e.g. the Razorpay webhook) can retry.
      await db
        .execute({ sql: "DELETE FROM order_emails WHERE tracking_code = ?", args: [order.tracking_code] })
        .catch(() => undefined);
    }
  }
}
