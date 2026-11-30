import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";
import { createPoster, listPosters } from "@/lib/storeDb";
import { parsePosterInput } from "@/lib/posterInput";

export async function GET(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  return NextResponse.json(listPosters());
}

export async function POST(request: NextRequest) {
  if (!(await isAdminRequest(request))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }
  const body = await request.json();
  const poster = parsePosterInput(body);
  if (!poster) return NextResponse.json({ error: "Poster details are invalid." }, { status: 400 });
  try {
    return NextResponse.json(createPoster(poster), { status: 201 });
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
      return NextResponse.json({ error: "A poster with this slug already exists." }, { status: 409 });
    }
    throw error;
  }
}
