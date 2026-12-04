import { notFound } from "next/navigation";
import { getPosterBySlug } from "@/lib/storeDb";
import { ProductClient } from "@/components/product";

export default async function PosterDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const row = await getPosterBySlug(slug);
  const poster = row && {
    id: row.id,
    title: row.title,
    slug: row.slug,
    category: row.category,
    elementSymbol: row.element_symbol,
    atomicNumber: row.atomic_number,
    chemicalCode: row.chemical_code,
    purity: row.purity,
    basePrice: row.base_price,
    description: row.description,
    imageUrl: row.image_url,
    variants: row.variants,
  };

  if (!poster) {
    notFound();
  }

  return <ProductClient poster={poster} />;
}
