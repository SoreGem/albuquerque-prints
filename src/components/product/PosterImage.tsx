"use client";

import Image, { type ImageProps } from "next/image";
import { getPosterImageUrl, isUploadedPosterImage, uploadedImageLoader } from "@/lib";

/**
 * next/image for poster photos. Uploaded photos (R2) are resized by /api/images;
 * remote photos go through the standard Next.js / Cloudflare Images optimizer.
 */
export default function PosterImage({ src, alt, ...props }: Omit<ImageProps, "src" | "loader"> & { src: string }) {
  const url = getPosterImageUrl(src);
  return (
    <Image
      {...props}
      src={url}
      alt={alt}
      loader={isUploadedPosterImage(url) ? uploadedImageLoader : undefined}
    />
  );
}
