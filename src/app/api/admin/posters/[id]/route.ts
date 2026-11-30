import { NextRequest, NextResponse } from "next/server";
import { isAdminRequest } from "@/lib/adminAuth";
import { deactivatePoster, getPosterById, setPosterActive, updatePoster } from "@/lib/storeDb";
import { parsePosterInput } from "@/lib/posterInput";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  const body = await request.json();
  if (
    body &&
    typeof body === "object" &&
    !Array.isArray(body) &&
    Object.keys(body).length === 1 &&
    typeof body.isActive === "boolean"
  ) {
    if (!setPosterActive(id, body.isActive)) {
      return NextResponse.json({ error: "Poster not found." }, { status: 404 });
    }
    return NextResponse.json({ success: true, isActive: body.isActive });
  }
  if (!getPosterById(id)) return NextResponse.json({ error: "Poster not found." }, { status: 404 });
  const poster = parsePosterInput(body, id);
  if (!poster) return NextResponse.json({ error: "Poster details are invalid." }, { status: 400 });
  try {
    return NextResponse.json(updatePoster(id, poster));
  } catch (error) {
    if (error instanceof Error && error.message.includes("UNIQUE constraint failed")) {
      return NextResponse.json({ error: "A poster with this slug already exists." }, { status: 409 });
    }
    throw error;
  }
}

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminRequest(request))) return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  const { id } = await context.params;
  if (!deactivatePoster(id)) return NextResponse.json({ error: "Poster not found." }, { status: 404 });
  return NextResponse.json({ success: true });
}
