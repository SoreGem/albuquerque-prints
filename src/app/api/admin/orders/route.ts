import { NextRequest, NextResponse } from "next/server";
import { listOrders } from "@/lib/storeDb";
import { isAdminRequest } from "@/lib/adminAuth";

export async function GET(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return NextResponse.json(await listOrders());
}
