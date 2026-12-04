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

/** Poster uploads live in the R2 bucket bound as POSTER_IMAGES (see wrangler.jsonc). */
export async function getPosterImageBucket(): Promise<PosterImageBucket> {
  const { env } = await getCloudflareContext({ async: true });
  const bucket = (env as unknown as { POSTER_IMAGES?: PosterImageBucket }).POSTER_IMAGES;
  if (!bucket) throw new Error("The POSTER_IMAGES R2 binding is not configured.");
  return bucket;
}

export function posterImageKey(filename: string) {
  return `posters/${filename}`;
}
