export type PosterSize = "A4" | "A3" | "A2";

import type { PosterCover } from "@/data";

/** The poster's front cover (Glass or Fiber), stored under the old name "frame". */
export type PosterFrame = PosterCover;

export interface CartItem {
  id: string;
  posterId: string;
  title: string;
  slug: string;
  imageUrl: string;
  chemicalCode: string;
  size: PosterSize;
  frame: PosterFrame;
  unitPrice: number;
  quantity: number;
}
