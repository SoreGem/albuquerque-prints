export type PosterSize = "A4" | "A3" | "A2";

export type PosterFrame =
  | "Unframed"
  | "Matte Black"
  | "Crystal Acrylic"
  | "Hazmat Yellow";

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
