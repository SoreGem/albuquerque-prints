import type { Poster } from "@/data";
import type { PosterFrame, PosterSize } from "@/types";

export const FALLBACK_POSTER_IMAGE =
  "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1000&q=80";

export function getPosterImageUrl(imageUrl: string | undefined): string {
  return imageUrl?.trim() ? imageUrl : FALLBACK_POSTER_IMAGE;
}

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
  const framePrices: Record<PosterFrame, number> = {
    Unframed: 0,
    "Matte Black": 250,
    "Crystal Acrylic": 550,
    "Hazmat Yellow": 400,
  };
  return poster.basePrice + sizePrices[size] + framePrices[frame];
}

/** Images uploaded through the admin are stored in R2 and served by /api/images. */
export function isUploadedPosterImage(imageUrl: string): boolean {
  return imageUrl.startsWith("/api/images/");
}

/** All photos of a poster in display order; falls back to the single cover image. */
export function getPosterImages(poster: Pick<Poster, "imageUrl" | "images">): string[] {
  const images = poster.images?.filter(Boolean) ?? [];
  return images.length > 0 ? images : [getPosterImageUrl(poster.imageUrl)];
}

/** next/image loader for uploaded photos: /api/images resizes them with Cloudflare Images. */
export function uploadedImageLoader({ src, width, quality }: { src: string; width: number; quality?: number }) {
  return `${src}?w=${width}&q=${quality ?? 80}`;
}
