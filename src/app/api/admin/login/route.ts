import { NextRequest, NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { createAdminSession } from "@/lib/adminAuth";

export async function POST(request: NextRequest) {
  const body: unknown = await request.json();
  const password =
    body && typeof body === "object" && "password" in body && typeof body.password === "string"
      ? body.password
      : "";
  if (!process.env.ADMIN_PASSWORD) {
    return NextResponse.json(
      { error: "ADMIN_PASSWORD is not configured." },
      { status: 503 },
    );
  }
  const expected = Buffer.from(process.env.ADMIN_PASSWORD);
  const supplied = Buffer.from(password);
  if (expected.length !== supplied.length || !timingSafeEqual(expected, supplied)) {
    return NextResponse.json({ error: "Invalid password." }, { status: 401 });
  }
  return createAdminSession(NextResponse.json({ success: true }));
}
