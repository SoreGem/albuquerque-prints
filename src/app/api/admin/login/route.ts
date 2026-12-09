import { NextRequest, NextResponse } from "next/server";
import { createAdminSession, isAdminPasswordConfigured, verifyAdminPassword } from "@/lib/adminAuth";

export async function POST(request: NextRequest) {
  const body: unknown = await request.json().catch(() => null);
  const password =
    body && typeof body === "object" && "password" in body && typeof body.password === "string"
      ? body.password
      : "";
  if (!(await isAdminPasswordConfigured())) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD is not configured." },
      { status: 503 },
    );
  }
  if (!(await verifyAdminPassword(password))) {
    return NextResponse.json({ error: "Invalid password." }, { status: 401 });
  }
  return createAdminSession(NextResponse.json({ success: true }));
}
