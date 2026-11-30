export interface PosterVariant {
  size: "A4" | "A3" | "A2";
  frame: "Unframed" | "Matte Black" | "Crystal Acrylic" | "Hazmat Yellow";
  price: number;
}

export interface Poster {
  id: string;
  title: string;
  slug: string;
  category: "Albuquerque Noir" | "Chemical Blue" | "Vamonos Collectibles";
  elementSymbol: string; // e.g., "Br", "Ba", "He"
  atomicNumber: number;
  chemicalCode: string;
  purity: string;
  basePrice: number;
  description: string;
  imageUrl: string;
  variants: PosterVariant[];
}

export const POSTERS: Poster[] = [
  {
    id: "1",
    title: "I Am The Danger",
    slug: "i-am-the-danger",
    category: "Albuquerque Noir",
    elementSymbol: "He",
    atomicNumber: 2,
    chemicalCode: "HE-991",
    purity: "99.1%",
    basePrice: 499,
    description:
      "Monochrome Heisenberg portrait cast against a toxic emerald glow with laboratory coordinate typography.",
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
    title: "The 99.1% Molecular Blueprint",
    slug: "the-99-1-molecular-blueprint",
    category: "Chemical Blue",
    elementSymbol: "Me",
    atomicNumber: 10,
    chemicalCode: "C10H15N",
    purity: "99.1%",
    basePrice: 599,
    description:
      "Detailed laboratory blueprint of chemical reaction apparatus, flasks, and the molecular formula on cyanotype paper.",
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
    title: "Better Call Saul: 505-842-5662",
    slug: "better-call-saul",
    category: "Vamonos Collectibles",
    elementSymbol: "Sa",
    atomicNumber: 42,
    chemicalCode: "SG-1992",
    purity: "95.0%",
    basePrice: 449,
    description:
      "Distressed retro billboard aesthetic celebrating Albuquerque’s most enterprising attorney. Constitution included.",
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
    title: "Los Pollos Hermanos Crest",
    slug: "los-pollos-hermanos",
    category: "Vamonos Collectibles",
    elementSymbol: "Po",
    atomicNumber: 84,
    chemicalCode: "GF-001",
    purity: "100%",
    basePrice: 529,
    description:
      "Crisp emblem of the finest fry-cook empire in the Southwest. The secret is in the meticulous perfection.",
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
    title: "Superlab subterranean",
    slug: "superlab-subterranean",
    category: "Chemical Blue",
    elementSymbol: "La",
    atomicNumber: 57,
    chemicalCode: "SL-2008",
    purity: "99.1%",
    basePrice: 649,
    description:
      "Industrial chrome distillation columns beneath the industrial laundry facility. Clean, clinical, untouchable.",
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
    title: "Vamonos Pest Control Banner",
    slug: "vamonos-pest-banner",
    category: "Albuquerque Noir",
    elementSymbol: "Va",
    atomicNumber: 23,
    chemicalCode: "VP-505",
    purity: "98.5%",
    basePrice: 479,
    description:
      "Fumigation tent aesthetic with the iconic bumblebee motif. When you need bugs exterminated quietly.",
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
