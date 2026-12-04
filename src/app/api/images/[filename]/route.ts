import { NextRequest, NextResponse } from "next/server";
import { getPosterImageBucket, posterImageKey } from "@/lib/imageStorage";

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

  const bucket = await getPosterImageBucket();
  const object = await bucket.get(posterImageKey(filename.toLowerCase()));
  if (!object) return new NextResponse("Not found", { status: 404 });

  return new Response(object.body, {
    headers: {
      "Content-Type": contentTypes[match[2].toLowerCase()],
      "Cache-Control": "public, max-age=31536000, immutable",
      ETag: object.httpEtag,
      "X-Content-Type-Options": "nosniff",
    },
  });
}
