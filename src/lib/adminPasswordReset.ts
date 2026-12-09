import { createHash, randomBytes } from "node:crypto";
import { STORE_DETAILS } from "@/constants";
import { emailLayout, escapeHtml, getOfficialEmail, sendEmail } from "@/lib/email";
import { setAdminPassword } from "@/lib/adminAuth";
import { getDatabase } from "@/lib/storeDb";

const RESET_LINK_MINUTES = 30;
// Stops the button from flooding the official inbox.
const MIN_SECONDS_BETWEEN_LINKS = 60;

function hashToken(token: string) {
  return createHash("sha256").update(token).digest("hex");
}

export type ResetRequestResult = "sent" | "throttled";

/** Creates a one-time reset link and emails it to the store's official address. */
export async function sendAdminResetLink(siteUrl: string): Promise<ResetRequestResult> {
  const officialEmail = getOfficialEmail();
  if (!officialEmail) throw new Error("No official email set (ADMIN_EMAIL or STORE_DETAILS.email).");

  const db = getDatabase();
  const now = new Date();
  const recent = await db.execute({
    sql: "SELECT 1 FROM admin_password_resets WHERE created_at > ? AND used_at IS NULL LIMIT 1",
    args: [new Date(now.getTime() - MIN_SECONDS_BETWEEN_LINKS * 1000).toISOString()],
  });
  if (recent.rows.length > 0) return "throttled";

  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(now.getTime() + RESET_LINK_MINUTES * 60 * 1000);
  await db.batch(
    [
      // Old links stop working once a new one is issued, and expired rows are tidied up.
      { sql: "DELETE FROM admin_password_resets WHERE expires_at < ? OR used_at IS NOT NULL", args: [now.toISOString()] },
      { sql: "UPDATE admin_password_resets SET used_at = ? WHERE used_at IS NULL", args: [now.toISOString()] },
      {
        sql: "INSERT INTO admin_password_resets (token_hash, created_at, expires_at, used_at) VALUES (?, ?, ?, NULL)",
        args: [hashToken(token), now.toISOString(), expiresAt.toISOString()],
      },
    ],
    "write",
  );

  const link = `${siteUrl}/admin/reset-password?token=${token}`;
  try {
    await sendEmail({
      to: officialEmail,
      subject: `${STORE_DETAILS.brandName} admin password reset`,
      html: emailLayout(
        "Reset your admin password",
        `<p style="margin:0 0 16px;font-size:14px;line-height:1.5;">
          Someone asked to reset the admin password for ${escapeHtml(STORE_DETAILS.brandName)}.
          This link works once and expires in ${RESET_LINK_MINUTES} minutes.
        </p>
        <p style="margin:0 0 24px;">
          <a href="${escapeHtml(link)}" style="display:inline-block;background:#facc15;color:#0a0a0a;padding:12px 20px;font-weight:bold;font-size:14px;text-decoration:none;">Set a new password</a>
        </p>
        <p style="margin:0;font-size:12px;color:#71717a;line-height:1.5;">
          If you did not ask for this, ignore this email; your password stays the same.<br>
          Link: <a href="${escapeHtml(link)}" style="color:#71717a;">${escapeHtml(link)}</a>
        </p>`,
      ),
      text: [
        `Someone asked to reset the admin password for ${STORE_DETAILS.brandName}.`,
        `Set a new password (works once, expires in ${RESET_LINK_MINUTES} minutes):`,
        link,
        "",
        "If you did not ask for this, ignore this email; your password stays the same.",
      ].join("\n"),
    });
  } catch (error) {
    // Unusable link: remove it so the throttle does not block a retry.
    await db
      .execute({ sql: "DELETE FROM admin_password_resets WHERE token_hash = ?", args: [hashToken(token)] })
      .catch(() => undefined);
    throw error;
  }
  return "sent";
}

/** Uses a reset link once. Returns false if the link is unknown, used or expired. */
export async function resetAdminPassword(token: string, newPassword: string): Promise<boolean> {
  if (!/^[0-9a-f]{64}$/.test(token)) return false;
  const now = new Date().toISOString();
  const claim = await getDatabase().execute({
    sql: "UPDATE admin_password_resets SET used_at = ? WHERE token_hash = ? AND used_at IS NULL AND expires_at > ?",
    args: [now, hashToken(token), now],
  });
  if (claim.rowsAffected !== 1) return false;
  await setAdminPassword(newPassword);
  return true;
}
