import { NextRequest, NextResponse } from "next/server";
import { MIN_ADMIN_PASSWORD_LENGTH } from "@/lib/adminAuth";
import { resetAdminPassword } from "@/lib/adminPasswordReset";

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const fields = body && typeof body === "object" ? (body as Record<string, unknown>) : {};
  const token = typeof fields.token === "string" ? fields.token : "";
  const password = typeof fields.password === "string" ? fields.password : "";

  if (password.length < MIN_ADMIN_PASSWORD_LENGTH || password.length > 200) {
    return NextResponse.json(
      { error: `Use a password of at least ${MIN_ADMIN_PASSWORD_LENGTH} characters.` },
      { status: 400 },
    );
  }
  if (!(await resetAdminPassword(token, password))) {
    return NextResponse.json(
      { error: "This reset link is invalid, already used or expired. Request a new one from the login page." },
      { status: 400 },
    );
  }
  return NextResponse.json({ success: true });
}
