import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";
import { updateOrder } from "@/lib/storeDb";
import { ORDER_STATUSES } from "@/types";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ trackingCode: string }> },
) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const { trackingCode } = await context.params;
  const body = await request.json();
  if (!ORDER_STATUSES.includes(body?.status)) {
    return NextResponse.json({ error: "Invalid status." }, { status: 400 });
  }
  const courierName = typeof body.courierName === "string" ? body.courierName.trim() : "";
  const trackingUrl = typeof body.trackingUrl === "string" ? body.trackingUrl.trim() : "";
  if (trackingUrl && !/^https?:\/\//i.test(trackingUrl)) {
    return NextResponse.json({ error: "Tracking URL must start with http:// or https://." }, { status: 400 });
  }
  const order = await updateOrder(
    trackingCode,
    body.status,
    courierName || null,
    trackingUrl || null,
  );
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  return NextResponse.json(order);
}
