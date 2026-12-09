import { NextRequest, NextResponse } from "next/server";
import { getEmailConfig, getOfficialEmail, getSiteUrl } from "@/lib/email";
import { sendAdminResetLink } from "@/lib/adminPasswordReset";

/** Emails a one-time admin password reset link to the store's official email. */
export async function POST(request: NextRequest) {
  if (!getOfficialEmail() || !getEmailConfig()) {
    return NextResponse.json(
      { error: "Password reset by email is not set up yet. Ask the developer to configure the official email." },
      { status: 503 },
    );
  }
  try {
    const result = await sendAdminResetLink(getSiteUrl(request));
    if (result === "throttled") {
      return NextResponse.json(
        { error: "A reset link was sent less than a minute ago. Check the official inbox, or try again shortly." },
        { status: 429 },
      );
    }
  } catch (error) {
    console.error("Admin password reset email failed.", error);
    return NextResponse.json({ error: "Could not send the reset email. Try again later." }, { status: 502 });
  }
  return NextResponse.json({ message: "A reset link has been sent to the store's official email." });
}
