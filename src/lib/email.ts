import type { NextRequest } from "next/server";
import { STORE_DETAILS } from "@/constants";
import { sendSmtpMail, type SmtpConfig } from "@/lib/smtp";

/**
 * Transactional email, sent one of two ways (both run in `next dev` and on Cloudflare Workers):
 *
 * - Gmail (or another mailbox) over SMTP: set SMTP_USER (the Gmail address) and
 *   SMTP_PASSWORD (a Google app password). No domain needed; Gmail allows about
 *   500 emails a day. Takes priority when set.
 * - Resend (https://resend.com): set RESEND_API_KEY and EMAIL_FROM (an address on a
 *   domain verified in Resend, e.g. "Wallfy Arts <orders@yourdomain.com>").
 *
 * Without either, emails are skipped and a warning is logged; nothing else breaks.
 */
export interface EmailMessage {
  to: string;
  subject: string;
  html: string;
  text: string;
  replyTo?: string;
}

export type EmailConfig =
  | { provider: "smtp"; smtp: SmtpConfig }
  | { provider: "resend"; apiKey: string; from: string };

/** The display name from EMAIL_FROM ("Wallfy Arts <x@y>" gives "Wallfy Arts"), else the brand name. */
function senderName(): string {
  const from = process.env.EMAIL_FROM?.trim() ?? "";
  const name = from.includes("<") ? from.slice(0, from.indexOf("<")).trim().replace(/^"|"$/g, "") : "";
  return name || STORE_DETAILS.brandName;
}

export function getEmailConfig(): EmailConfig | null {
  const smtpUser = process.env.SMTP_USER?.trim();
  const smtpPassword = process.env.SMTP_PASSWORD?.replace(/\s+/g, "");
  if (smtpUser && smtpPassword) {
    return {
      provider: "smtp",
      smtp: {
        host: process.env.SMTP_HOST?.trim() || "smtp.gmail.com",
        port: Number(process.env.SMTP_PORT?.trim() || 465),
        user: smtpUser,
        password: smtpPassword,
        fromName: senderName(),
      },
    };
  }
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const from = process.env.EMAIL_FROM?.trim();
  if (!apiKey || !from) return null;
  return { provider: "resend", apiKey, from };
}

/** Sends one email. Throws if email is not configured or the provider rejects it. */
export async function sendEmail(message: EmailMessage): Promise<void> {
  const config = getEmailConfig();
  if (!config) {
    throw new Error("Email is not configured: set SMTP_USER and SMTP_PASSWORD (Gmail), or RESEND_API_KEY and EMAIL_FROM.");
  }
  if (config.provider === "smtp") {
    await sendSmtpMail(config.smtp, message);
    return;
  }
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

/** One periodic-table tile of the site logo, built with a table so mail clients render it. */
function logoTile(number: number, symbol: string) {
  return `<td style="width:34px;height:34px;background:#064e3b;border:2px solid #10b981;padding:1px 2px;font-family:'Courier New',monospace;vertical-align:top;">
    <div style="font-size:8px;line-height:9px;color:#6ee7b7;">${number}</div>
    <div style="font-size:15px;line-height:17px;font-weight:bold;color:#ffffff;text-align:center;">${symbol}</div>
  </td>`;
}

/** The site's "[W]allfy [Ar]ts" logo; any other brand name is shown as plain text. */
function emailLogo() {
  const brand = escapeHtml(STORE_DETAILS.brandName);
  if (STORE_DETAILS.brandName.trim().toLowerCase() !== "wallfy arts") {
    return `<span style="color:#facc15;font-weight:bold;font-size:16px;letter-spacing:1px;text-transform:uppercase;">${brand}</span>`;
  }
  const word = (text: string) =>
    `<td style="padding:0 6px 0 3px;color:#ffffff;font-weight:900;font-size:18px;letter-spacing:1px;text-transform:uppercase;font-family:Arial,Helvetica,sans-serif;">${text}</td>`;
  return `<table role="presentation" cellpadding="0" cellspacing="0" aria-label="${brand}"><tr>
    ${logoTile(74, "W")}${word("allfy")}${logoTile(18, "Ar")}${word("ts")}
  </tr></table>`;
}

/** Wraps email body HTML in a simple layout that renders in common mail clients. */
export function emailLayout(title: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <title>${escapeHtml(title)}</title>
  </head>
  <body style="margin:0;padding:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f4f5;padding:24px 0;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border:1px solid #e4e4e7;">
          <tr><td style="background:#0a0a0a;padding:16px 24px;">
            ${emailLogo()}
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
