import { notFound } from "next/navigation";
import { POSTERS } from "@/data/posters";
import PosterClient from "./PosterClient";

export default async function PosterDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const poster = POSTERS.find((p) => p.slug === slug);

  if (!poster) {
    notFound();
  }

  return <PosterClient poster={poster} />;
}
