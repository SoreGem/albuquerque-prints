import { NextRequest, NextResponse } from "next/server";
import { getOrderForTracking } from "@/lib/storeDb";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ trackingCode: string }> },
) {
  const { trackingCode } = await context.params;
  const order = await getOrderForTracking(trackingCode.trim().toUpperCase());
  if (!order) return NextResponse.json({ error: "Order not found." }, { status: 404 });
  return NextResponse.json(order);
}
