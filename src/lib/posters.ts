import { GLASS_COVER_ADDON, type Poster } from "@/data";
import type { PosterFrame, PosterSize } from "@/types";

export function getVariantPrice(
  poster: Poster,
  size: PosterSize,
  frame: PosterFrame,
): number {
  const variant = poster.variants.find(
    (candidate) => candidate.size === size && candidate.frame === frame,
  );
  if (variant) return variant.price;

  const sizePrices: Record<PosterSize, number> = { A4: 0, A3: 200, A2: 500 };
  return poster.basePrice + sizePrices[size] + (frame === "Glass" ? GLASS_COVER_ADDON : 0);
}

/** Label for a cart/order line's cover, e.g. "Glass cover". Old orders show their frame name. */
export function formatCover(frame: string): string {
  return frame === "Glass" || frame === "Fiber" ? `${frame} cover` : frame;
}

/** Images uploaded through the admin are stored in R2 and served by /api/images. */
export function isUploadedPosterImage(imageUrl: string): boolean {
  return imageUrl.startsWith("/api/images/");
}

/**
 * All photos of a poster in display order; falls back to the single cover image.
 * Always returns at least one entry ("" when there is no photo, which PosterImage
 * renders as a "no photo" tile).
 */
export function getPosterImages(poster: Pick<Poster, "imageUrl" | "images">): string[] {
  const images = poster.images?.filter(Boolean) ?? [];
  return images.length > 0 ? images : [poster.imageUrl?.trim() ?? ""];
}

/** next/image loader for uploaded photos: /api/images resizes them with Cloudflare Images. */
export function uploadedImageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  return `${src}?w=${width}&q=${quality ?? 80}`;
}
