import { NextResponse } from "next/server";
import { listPosters, toStorefrontPoster } from "@/lib/storeDb";

export async function GET() {
  return NextResponse.json((await listPosters(true)).map(toStorefrontPoster));
}
