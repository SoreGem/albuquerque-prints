import { NextRequest, NextResponse } from "next/server";
import { getPosterImageBucket, posterImageKey, resizeImage } from "@/lib/imageStorage";

const contentTypes: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

// Only these widths are produced, which keeps Cloudflare Images usage small and cacheable.
// Keep in sync with the loader in src/lib/posters.ts.
const ALLOWED_WIDTHS = [96, 256, 384, 640, 828, 1200, 1920];

function cacheHeaders(contentType: string, etag: string) {
  return {
    "Content-Type": contentType,
    "Cache-Control": "public, max-age=31536000, immutable",
    ETag: etag,
    Vary: "Accept",
    "X-Content-Type-Options": "nosniff",
  };
}

/**
 * Local runs (`next dev` / `next start`) use an empty, emulated R2 bucket. If
 * IMAGE_FALLBACK_ORIGIN is set (e.g. the live site URL), images missing locally
 * are redirected there instead of returning 404.
 */
function fallbackRedirect(request: NextRequest) {
  const origin = process.env.IMAGE_FALLBACK_ORIGIN?.trim();
  if (!origin) return null;
  try {
    const target = new URL(request.nextUrl.pathname + request.nextUrl.search, origin);
    if (target.host === request.nextUrl.host) return null; // never redirect to ourselves
    return NextResponse.redirect(target, 307);
  } catch {
    return null;
  }
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ filename: string }> },
) {
  const { filename } = await context.params;
  const match = /^([a-f0-9-]{36})\.(jpg|png|webp|gif)$/i.exec(filename);
  if (!match) return new NextResponse("Not found", { status: 404 });
  const extension = match[2].toLowerCase();

  const bucket = await getPosterImageBucket();
  const key = posterImageKey(filename.toLowerCase());

  const requestedWidth = Number(request.nextUrl.searchParams.get("w"));
  const width = ALLOWED_WIDTHS.find((allowed) => allowed >= requestedWidth) ?? ALLOWED_WIDTHS.at(-1)!;
  if (requestedWidth > 0 && extension !== "gif") {
    const object = await bucket.get(key);
    if (!object) return fallbackRedirect(request) ?? new NextResponse("Not found", { status: 404 });
    const quality = Math.min(Math.max(Number(request.nextUrl.searchParams.get("q")) || 80, 40), 90);
    const accept = request.headers.get("accept") ?? "";
    const format = accept.includes("image/avif")
      ? "image/avif"
      : accept.includes("image/webp")
        ? "image/webp"
        : "image/jpeg";
    const resized = await resizeImage(object.body, width, quality, format);
    if (resized?.ok && resized.body) {
      return new Response(resized.body, {
        headers: cacheHeaders(format, `${object.httpEtag}-${width}-${quality}-${format}`),
      });
    }
  }

  // Original file (also the fallback when resizing is unavailable).
  const object = await bucket.get(key);
  if (!object) return fallbackRedirect(request) ?? new NextResponse("Not found", { status: 404 });
  return new Response(object.body, { headers: cacheHeaders(contentTypes[extension], object.httpEtag) });
}
