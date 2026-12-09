import type { NextRequest } from "next/server";
import { STORE_DETAILS } from "@/constants";

/**
 * Transactional email through Resend (https://resend.com), called over plain
 * fetch so it runs the same in `next dev` and on Cloudflare Workers.
 *
 * Set RESEND_API_KEY and EMAIL_FROM (an address on a domain verified in Resend,
 * e.g. "Albuquerque Prints <orders@yourdomain.com>"). Without them, emails are
 * skipped and a warning is logged; nothing else breaks.
 */
export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

export function getEmailConfig() {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) return null;
  return { apiKey, from };
}

/** Sends one email. Throws if email is not configured or Resend rejects it. */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const config = getEmailConfig();
  if (!config) throw new Error("Email is not configured: set RESEND_API_KEY and EMAIL_FROM.");
  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from: config.from,
      to: [message.to],
      subject: message.subject,
      html: message.html,
      text: message.text,
      ...(message.replyTo ? { reply_to: message.replyTo } : {}),
    }),
  });
  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Resend rejected the email (${response.status}): ${detail.slice(0, 300)}`);
  }
}

/** The store's official address: ADMIN_EMAIL, or the contact email in storeDetails.ts. */
export function getOfficialEmail(): string | null {
  return process.env.ADMIN_EMAIL?.trim() || STORE_DETAILS.email.trim() || null;
}

/**
 * Public base URL for links in emails. SITE_URL wins so links never depend on a
 * request's Host header; otherwise the request's own origin is used.
 */
export function getSiteUrl(request: NextRequest): string {
  const configured = process.env.SITE_URL?.trim();
  return (configured || request.nextUrl.origin).replace(/\/+$/, "");
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Wraps email body HTML in a simple layout that renders in common mail clients. */
export function emailLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html>
  <body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 0;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e4e4e7;">
          <tr><td style="background:#0a0a0a;padding:18px 24px;color:#facc15;font-weight:bold;font-size:16px;letter-spacing:1px;text-transform:uppercase;">
            ${escapeHtml(STORE_DETAILS.brandName)}
          </td></tr>
          <tr><td style="padding:24px;">
            <h1 style="margin:0 0 16px;font-size:20px;">${escapeHtml(title)}</h1>
            ${bodyHtml}
          </td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`;
}
