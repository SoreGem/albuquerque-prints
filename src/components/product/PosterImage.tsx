"use client";

import { useState } from "react";
import Image, { type ImageProps } from "next/image";
import { ImageOff } from "lucide-react";
import { isUploadedPosterImage, uploadedImageLoader } from "@/lib";

type PosterImageProps = Omit<ImageProps, "src" | "loader" | "placeholder"> & {
  src: string | undefined;
  /** Show a pulsing grey box until the photo has loaded. Off for overlay images. */
  showPlaceholder?: boolean;
};

/**
 * next/image for poster photos. Uploaded photos (R2) are resized by /api/images;
 * remote photos go through the standard Next.js / Cloudflare Images optimizer.
 * While a photo loads a neutral placeholder is shown, and a missing or broken
 * photo shows a "no photo" tile instead of an unrelated stock image.
 */
export default function PosterImage({
  src,
  alt,
  className = "",
  showPlaceholder = true,
  onLoad,
  onError,
  ...props
}: PosterImageProps) {
  const url = src?.trim() ?? "";
  // Tracked per URL so a new photo in the same slot starts in the loading state again.
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  if (!url || failedUrl === url) {
    if (!showPlaceholder) return null;
    const sizing = props.fill ? "absolute inset-0" : "shrink-0";
    return (
      <div
        role="img"
        aria-label={alt || "Photo unavailable"}
        className={`${sizing} flex items-center justify-center border border-neutral-800 bg-neutral-900 text-neutral-600`}
        style={props.fill ? undefined : { width: Number(props.width), height: Number(props.height) }}
      >
        <ImageOff className="h-1/4 max-h-8 w-1/4 max-w-8" aria-hidden />
      </div>
    );
  }

  const loading = showPlaceholder && loadedUrl !== url;
  return (
    <Image
      {...props}
      src={url}
      alt={alt}
      loader={isUploadedPosterImage(url) ? uploadedImageLoader : undefined}
      className={loading ? `${className} animate-pulse bg-neutral-800` : className}
      onLoad={(event) => {
        setLoadedUrl(url);
        onLoad?.(event);
      }}
      onError={(event) => {
        setFailedUrl(url);
        onError?.(event);
      }}
    />
  );
}
