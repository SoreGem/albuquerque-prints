/** Front cover of the frame. Stored in a variant's `frame` field. */
export const POSTER_COVERS = ["Glass", "Fiber"] as const;
export type PosterCover = (typeof POSTER_COVERS)[number];

/** Extra cost of a glass front over fiber when a poster has no explicit variant price. */
export const GLASS_COVER_ADDON = 150;

export interface PosterVariant {
  size: "A4" | "A3" | "A2";
  /** Front cover (Glass or Fiber); the field keeps its old name so stored data stays compatible. */
  frame: PosterCover;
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
    basePrice: 749,
    description:
      "Monochrome desert silhouette under a toxic emerald sky, framed by laboratory coordinate typography.",
    imageUrl:
      "https://images.unsplash.com/photo-1579783900882-c0d3dad7b119?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Fiber", price: 749 },
      { size: "A4", frame: "Glass", price: 899 },
      { size: "A3", frame: "Fiber", price: 949 },
      { size: "A3", frame: "Glass", price: 1099 },
      { size: "A2", frame: "Fiber", price: 1449 },
      { size: "A2", frame: "Glass", price: 1599 },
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
    basePrice: 849,
    description:
      "Detailed laboratory blueprint of flasks, condensers and reaction apparatus, rendered in copper-sulfate blue on cyanotype paper.",
    imageUrl:
      "https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Fiber", price: 849 },
      { size: "A4", frame: "Glass", price: 999 },
      { size: "A3", frame: "Fiber", price: 1049 },
      { size: "A3", frame: "Glass", price: 1199 },
      { size: "A2", frame: "Fiber", price: 1599 },
      { size: "A2", frame: "Glass", price: 1749 },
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
    basePrice: 699,
    description:
      "Distressed retro roadside billboard with buzzing neon and a vacancy sign glowing over the high desert.",
    imageUrl:
      "https://images.unsplash.com/photo-1541701494587-cb58502866ab?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Fiber", price: 699 },
      { size: "A4", frame: "Glass", price: 849 },
      { size: "A3", frame: "Fiber", price: 899 },
      { size: "A3", frame: "Glass", price: 1049 },
      { size: "A2", frame: "Fiber", price: 1399 },
      { size: "A2", frame: "Glass", price: 1549 },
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
    basePrice: 779,
    description:
      "Crisp vintage emblem for an all-night roadside diner: chrome counters, hot coffee and endless highway.",
    imageUrl:
      "https://images.unsplash.com/photo-1550684848-fac1c5b4e853?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Fiber", price: 779 },
      { size: "A4", frame: "Glass", price: 929 },
      { size: "A3", frame: "Fiber", price: 979 },
      { size: "A3", frame: "Glass", price: 1129 },
      { size: "A2", frame: "Fiber", price: 1499 },
      { size: "A2", frame: "Glass", price: 1649 },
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
    basePrice: 899,
    description:
      "Industrial chrome distillation columns in a sealed, spotless lab. Clean, clinical, untouchable.",
    imageUrl:
      "https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Fiber", price: 899 },
      { size: "A4", frame: "Glass", price: 1049 },
      { size: "A3", frame: "Fiber", price: 1099 },
      { size: "A3", frame: "Glass", price: 1249 },
      { size: "A2", frame: "Fiber", price: 1699 },
      { size: "A2", frame: "Glass", price: 1849 },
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
    basePrice: 729,
    description:
      "Monsoon clouds rolling over the desert foothills at dusk, printed in deep charcoal and electric yellow.",
    imageUrl:
      "https://images.unsplash.com/photo-1509198397868-475647b2a1e5?auto=format&fit=crop&w=1000&q=80",
    variants: [
      { size: "A4", frame: "Fiber", price: 729 },
      { size: "A4", frame: "Glass", price: 879 },
      { size: "A3", frame: "Fiber", price: 929 },
      { size: "A3", frame: "Glass", price: 1079 },
      { size: "A2", frame: "Fiber", price: 1429 },
      { size: "A2", frame: "Glass", price: 1579 },
    ],
  },
];
