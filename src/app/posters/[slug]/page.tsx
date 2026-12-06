import { notFound } from "next/navigation";
import { getPosterBySlug, toStorefrontPoster } from "@/lib/storeDb";
import { ProductClient } from "@/components/product";

export default async function PosterDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const row = await getPosterBySlug(slug);
  if (!row) notFound();

  return <ProductClient poster={toStorefrontPoster(row)} />;
}
