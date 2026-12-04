import { NextResponse } from "next/server";
import { listPosters } from "@/lib/storeDb";

export async function GET() {
  const posters = (await listPosters(true)).map((poster) => ({
    id: poster.id,
    title: poster.title,
    slug: poster.slug,
    category: poster.category,
    elementSymbol: poster.element_symbol,
    atomicNumber: poster.atomic_number,
    chemicalCode: poster.chemical_code,
    purity: poster.purity,
    basePrice: poster.base_price,
    description: poster.description,
    imageUrl: poster.image_url,
    variants: poster.variants,
  }));
  return NextResponse.json(posters);
}
