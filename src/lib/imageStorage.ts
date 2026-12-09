import { getCloudflareContext } from "@opennextjs/cloudflare";

/** The subset of the Workers R2 API this app uses. */
export interface PosterImageObject {
  body: ReadableStream;
  httpEtag: string;
}

export interface PosterImageBucket {
  get(key: string): Promise<PosterImageObject | null>;
  put(
    key: string,
    value: ArrayBuffer | Uint8Array,
    options?: { httpMetadata?: { contentType?: string } },
  ): Promise<unknown>;
}

/** The subset of the Cloudflare Images binding used to resize uploads. */
interface ImagesBinding {
  input(stream: ReadableStream): {
    transform(options: { width?: number; fit?: "scale-down" }): {
      output(options: { format: string; quality?: number }): Promise<{ response(): Response }>;
    };
  };
}

async function getEnv() {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as { POSTER_IMAGES?: PosterImageBucket; IMAGES?: ImagesBinding };
}

/** Poster uploads live in the R2 bucket bound as POSTER_IMAGES (see wrangler.jsonc). */
export async function getPosterImageBucket(): Promise<PosterImageBucket> {
  const bucket = (await getEnv()).POSTER_IMAGES;
  if (!bucket) throw new Error("The POSTER_IMAGES R2 binding is not configured.");
  return bucket;
}

export function posterImageKey(filename: string) {
  return `posters/${filename}`;
}

/**
 * Resizes an image with the Cloudflare Images binding. Returns null when the binding
 * is unavailable (e.g. local dev) or the transform fails, so callers can serve the original.
 */
export async function resizeImage(
  body: ReadableStream,
  width: number,
  quality: number,
  format: "image/avif" | "image/webp" | "image/jpeg",
): Promise<Response | null> {
  const images = (await getEnv()).IMAGES;
  if (!images) return null;
  try {
    const result = await images
      .input(body)
      .transform({ width, fit: "scale-down" })
      .output({ format, quality });
    return result.response();
  } catch (error) {
    console.error("Image resize failed", error);
    return null;
  }
}
