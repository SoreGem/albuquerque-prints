import { readFile } from "node:fs/promises";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";

const contentTypes: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ filename: string }> },
) {
  const { filename } = await context.params;
  const match = /^([a-f0-9-]{36})\.(jpg|png|webp|gif)$/i.exec(filename);
  if (!match) return new NextResponse("Not found", { status: 404 });

  const directory = path.join(process.cwd(), "data", "uploads", "posters");
  try {
    const image = await readFile(path.join(directory, filename));
    return new Response(image, {
      headers: {
        "Content-Type": contentTypes[match[2].toLowerCase()],
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    if (error && typeof error === "object" && "code" in error && error.code === "ENOENT") {
      return new NextResponse("Not found", { status: 404 });
    }
    throw error;
  }
}
