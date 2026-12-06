export interface PosterVariant {
  size: "A4" | "A3" | "A2";
  frame: "Unframed" | "Matte Black" | "Crystal Acrylic" | "Hazmat Yellow";
  price: number;
}

/** Catalog categories, in the order shown on the home page filter. */
export const POSTER_CATEGORIES = [
  "Gaming",
  "Anime",
  "Motorsport",
  "Music",
  "Cars",
  "Albuquerque Noir",
  "Chemical Blue",
  "Desert Roadside",
] as const;

export type PosterCategory = (typeof POSTER_CATEGORIES)[number];

export interface Poster {
  id: string;
  title: string;
  slug: string;
  category: PosterCategory;
  elementSymbol: string; // e.g., "He", "Ne", "Cr"
  atomicNumber: number;
  chemicalCode: string;
  purity: string;
  basePrice: number;
  description: string;
  /** Cover image; always equal to images[0] when images is present. */
  imageUrl: string;
  /** All photos in display order (cover first). */
  images?: string[];
  variants: PosterVariant[];
}

export const POSTERS: Poster[] = [
  {
    id: "1",
    title: "Emerald Hour",
    slug: "emerald-hour",
    category: "Albuquerque Noir",
    elementSymbol: "He",
    atomicNumber: 2,
    chemicalCode: "HE-002",
    purity: "98.7%",
    basePrice: 499,
    description:
      "Monochrome desert silhouette under a toxic emerald sky, framed by laboratory coordinate typography.",
    imageUrl:
      "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Unframed", price: 499 },
      { size: "A4", frame: "Matte Black", price: 749 },
      { size: "A3", frame: "Unframed", price: 699 },
      { size: "A3", frame: "Matte Black", price: 949 },
      { size: "A2", frame: "Crystal Acrylic", price: 1449 },
    ],
  },
  {
    id: "2",
    title: "Molecular Blueprint No. 29",
    slug: "molecular-blueprint-no-29",
    category: "Chemical Blue",
    elementSymbol: "Cu",
    atomicNumber: 29,
    chemicalCode: "CUSO4-5H2O",
    purity: "97.4%",
    basePrice: 599,
    description:
      "Detailed laboratory blueprint of flasks, condensers and reaction apparatus, rendered in copper-sulfate blue on cyanotype paper.",
    imageUrl:
      "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Unframed", price: 599 },
      { size: "A4", frame: "Matte Black", price: 849 },
      { size: "A3", frame: "Unframed", price: 799 },
      { size: "A3", frame: "Matte Black", price: 1049 },
      { size: "A2", frame: "Hazmat Yellow", price: 1599 },
    ],
  },
  {
    id: "3",
    title: "Neon Vacancy Motel",
    slug: "neon-vacancy-motel",
    category: "Desert Roadside",
    elementSymbol: "Ne",
    atomicNumber: 10,
    chemicalCode: "NE-066",
    purity: "95.0%",
    basePrice: 449,
    description:
      "Distressed retro roadside billboard with buzzing neon and a vacancy sign glowing over the high desert.",
    imageUrl:
      "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Unframed", price: 449 },
      { size: "A4", frame: "Matte Black", price: 699 },
      { size: "A3", frame: "Unframed", price: 649 },
      { size: "A3", frame: "Matte Black", price: 899 },
      { size: "A2", frame: "Hazmat Yellow", price: 1399 },
    ],
  },
  {
    id: "4",
    title: "High Desert Diner Crest",
    slug: "high-desert-diner-crest",
    category: "Desert Roadside",
    elementSymbol: "Cr",
    atomicNumber: 24,
    chemicalCode: "CR-024",
    purity: "100%",
    basePrice: 529,
    description:
      "Crisp vintage emblem for an all-night roadside diner: chrome counters, hot coffee and endless highway.",
    imageUrl:
      "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Unframed", price: 529 },
      { size: "A4", frame: "Matte Black", price: 779 },
      { size: "A3", frame: "Unframed", price: 729 },
      { size: "A2", frame: "Crystal Acrylic", price: 1499 },
    ],
  },
  {
    id: "5",
    title: "Clean Room Distillery",
    slug: "clean-room-distillery",
    category: "Chemical Blue",
    elementSymbol: "La",
    atomicNumber: 57,
    chemicalCode: "LA-057",
    purity: "99.4%",
    basePrice: 649,
    description:
      "Industrial chrome distillation columns in a sealed, spotless lab. Clean, clinical, untouchable.",
    imageUrl:
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Unframed", price: 649 },
      { size: "A4", frame: "Matte Black", price: 899 },
      { size: "A3", frame: "Unframed", price: 849 },
      { size: "A2", frame: "Hazmat Yellow", price: 1699 },
    ],
  },
  {
    id: "6",
    title: "Monsoon Over the Foothills",
    slug: "monsoon-over-the-foothills",
    category: "Albuquerque Noir",
    elementSymbol: "Si",
    atomicNumber: 14,
    chemicalCode: "SI-014",
    purity: "98.5%",
    basePrice: 479,
    description:
      "Monsoon clouds rolling over the desert foothills at dusk, printed in deep charcoal and electric yellow.",
    imageUrl:
      "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Unframed", price: 479 },
      { size: "A4", frame: "Matte Black", price: 729 },
      { size: "A3", frame: "Unframed", price: 679 },
      { size: "A2", frame: "Crystal Acrylic", price: 1429 },
    ],
  },
];
