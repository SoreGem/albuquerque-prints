import type { Poster, PosterVariant } from "@/data";
import type { PosterRecord } from "@/lib/storeDb";

const categories: Poster["category"][] = [
  "Albuquerque Noir",
  "Chemical Blue",
  "Desert Roadside",
];
const sizes = ["A4", "A3", "A2"] as const;
const frames = ["Unframed", "Matte Black", "Crystal Acrylic", "Hazmat Yellow"] as const;

export type PosterInput = Omit<PosterRecord, "created_at" | "updated_at">;

export const MAX_POSTER_IMAGES = 10;

function isValidImageUrl(imageUrl: string) {
  if (/^\/api\/images\/[a-f0-9-]{36}\.(jpg|png|webp|gif)$/i.test(imageUrl)) return true;
  try {
    return ["http:", "https:"].includes(new URL(imageUrl).protocol);
  } catch {
    return false;
  }
}

export function parsePosterInput(value: unknown, id?: string): PosterInput | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  const fields = [
    "title",
    "slug",
    "category",
    "elementSymbol",
    "chemicalCode",
    "purity",
    "description",
  ] as const;
  if (fields.some((field) => typeof body[field] !== "string" || !body[field].trim())) return null;
  if (!categories.includes(body.category as Poster["category"])) return null;

  const title = String(body.title).trim();
  const slug = String(body.slug).trim().toLowerCase();
  // Photos in display order; the first is the cover. Older clients send only imageUrl.
  const rawImages = Array.isArray(body.images)
    ? body.images
    : typeof body.imageUrl === "string"
      ? [body.imageUrl]
      : [];
  const images = [...new Set(rawImages.map((image) => String(image).trim()).filter(Boolean))];
  if (images.length === 0 || images.length > MAX_POSTER_IMAGES || !images.every(isValidImageUrl)) {
    return null;
  }
  const atomicNumber = Number(body.atomicNumber);
  const basePrice = Number(body.basePrice);
  if (
    title.length > 180 ||
    !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) ||
    !Number.isInteger(atomicNumber) ||
    atomicNumber < 0 ||
    !Number.isSafeInteger(basePrice) ||
    basePrice < 0
  ) {
    return null;
  }

  if (!Array.isArray(body.variants) || body.variants.length === 0) return null;
  const variants: PosterVariant[] = [];
  const uniqueVariants = new Set<string>();
  for (const candidate of body.variants) {
    if (!candidate || typeof candidate !== "object" || Array.isArray(candidate)) return null;
    const variant = candidate as Record<string, unknown>;
    if (
      !sizes.includes(variant.size as (typeof sizes)[number]) ||
      !frames.includes(variant.frame as (typeof frames)[number]) ||
      typeof variant.price !== "number" ||
      !Number.isSafeInteger(variant.price) ||
      Number(variant.price) < 0
    ) {
      return null;
    }
    const key = `${variant.size}-${variant.frame}`;
    if (uniqueVariants.has(key)) return null;
    uniqueVariants.add(key);
    variants.push({
      size: variant.size as PosterVariant["size"],
      frame: variant.frame as PosterVariant["frame"],
      price: Number(variant.price),
    });
  }

  return {
    id: id || (typeof body.id === "string" ? body.id : crypto.randomUUID()),
    title,
    slug,
    category: body.category as Poster["category"],
    element_symbol: String(body.elementSymbol).trim(),
    atomic_number: atomicNumber,
    chemical_code: String(body.chemicalCode).trim(),
    purity: String(body.purity).trim(),
    base_price: basePrice,
    description: String(body.description).trim(),
    image_url: images[0],
    images,
    variants,
    is_active: body.isActive !== false,
  };
}
