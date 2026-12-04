"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import type { Poster } from "@/data";
import { useCartStore } from "@/store";
import { getPosterImageUrl, getVariantPrice, isUploadedPosterImage } from "@/lib";
import { StoreNavigationMenu } from "@/components/layout";
import {
  ArrowLeft,
  Check,
  ShieldCheck,
  Truck,
  ShoppingBag,
} from "lucide-react";

export default function ProductClient({ poster }: { poster: Poster }) {
  const [selectedSize, setSelectedSize] = useState<"A4" | "A3" | "A2">("A4");
  const [selectedFrame, setSelectedFrame] = useState<
    "Unframed" | "Matte Black" | "Crystal Acrylic" | "Hazmat Yellow"
  >("Unframed");
  const [quantity, setQuantity] = useState(1);
  const [addedNotice, setAddedNotice] = useState(false);

  // Cart Store
  const { addItem, getTotalItems } = useCartStore();

  const unitPrice = getVariantPrice(poster, selectedSize, selectedFrame);
  const totalPrice = unitPrice * quantity;

  const frameBorderStyles = {
    Unframed: "border border-neutral-800 p-0",
    "Matte Black": "border-8 border-black p-2 bg-neutral-900 shadow-2xl",
    "Crystal Acrylic":
      "border-4 border-sky-400 p-2 bg-neutral-900 shadow-[0_0_25px_rgba(56,189,248,0.4)]",
    "Hazmat Yellow":
      "border-4 border-yellow-400 p-2 bg-neutral-900 shadow-[0_0_25px_rgba(247,208,44,0.4)]",
  };

  const handleAddToCart = () => {
    addItem({
      posterId: poster.id,
      title: poster.title,
      slug: poster.slug,
      imageUrl: poster.imageUrl,
      chemicalCode: poster.chemicalCode,
      size: selectedSize,
      frame: selectedFrame,
      unitPrice: unitPrice,
      quantity: quantity,
    });
    setAddedNotice(true);
    setTimeout(() => setAddedNotice(false), 3000);
  };

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 font-sans pb-24">
      {/* Top Navbar */}
      <nav className="sticky top-0 z-40 bg-neutral-950/90 backdrop-blur-md border-b border-neutral-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-neutral-400 hover:text-yellow-400 uppercase tracking-wider transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Catalog
          </Link>

          {/* Cart Page Link Button */}
          <div className="flex items-center gap-2">
            <Link
              href="/cart"
              className="flex items-center gap-2 px-3.5 py-1.5 bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 hover:border-yellow-400 text-xs font-mono text-white transition-colors cursor-pointer"
            >
              <ShoppingBag className="w-4 h-4 text-yellow-400" />
              <span>Batch Queue</span>
              <span className="px-1.5 py-0.2 bg-yellow-400 text-neutral-950 font-bold text-[10px] rounded-full">
                {getTotalItems()}
              </span>
            </Link>
            <StoreNavigationMenu />
          </div>
        </div>
      </nav>

      {/* Main Container */}
      <div className="max-w-6xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-start">
          {/* Left: Dynamic Poster Preview */}
          <div className="space-y-4">
            <div className="bg-neutral-900/60 p-6 sm:p-10 border border-neutral-800 flex items-center justify-center">
              <div
                className={`transition-all duration-300 max-w-sm w-full aspect-[3/4] relative ${frameBorderStyles[selectedFrame]}`}
              >
                <Image
                  src={getPosterImageUrl(poster.imageUrl)}
                  unoptimized={isUploadedPosterImage(getPosterImageUrl(poster.imageUrl))}
                  alt={poster.title}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="w-full h-full object-cover"
                />

                <div className="absolute top-2 left-2 w-10 h-10 bg-neutral-950 border border-emerald-400 flex flex-col justify-between p-0.5 text-center font-mono shadow-md">
                  <span className="text-[7px] text-emerald-300 text-left">
                    {poster.atomicNumber}
                  </span>
                  <span className="text-sm font-bold text-white leading-none">
                    {poster.elementSymbol}
                  </span>
                  <span className="text-[5px] text-emerald-300 uppercase leading-none">
                    {poster.purity}
                  </span>
                </div>
              </div>
            </div>

            <p className="text-center font-mono text-xs text-yellow-400">
              ⚡ Selected: {selectedSize} Size with {selectedFrame}
            </p>
          </div>

          {/* Right: Selectors & Price */}
          <div className="space-y-8">
            <div>
              <div className="flex items-center gap-2 mb-2 font-mono text-xs">
                <span className="px-2 py-0.5 bg-emerald-950 border border-emerald-500/40 text-emerald-400 font-bold uppercase">
                  {poster.category}
                </span>
                <span className="text-neutral-500">•</span>
                <span className="text-yellow-400 font-bold">
                  PURITY {poster.purity}
                </span>
              </div>
              <h1 className="text-3xl sm:text-4xl font-black uppercase text-white tracking-tight">
                {poster.title}
              </h1>
              <p className="text-neutral-400 text-sm mt-3 leading-relaxed">
                {poster.description}
              </p>
            </div>

            {/* 1. Size Options */}
            <div className="space-y-3">
              <label className="text-xs font-mono uppercase text-neutral-400 tracking-wider flex justify-between">
                <span>1. Choose Size</span>
                <span className="text-yellow-400 font-bold">
                  Active: {selectedSize}
                </span>
              </label>
              <div className="grid grid-cols-3 gap-3">
                {[
                  {
                    id: "A4" as const,
                    label: "A4",
                    dims: "21.0 x 29.7 cm",
                    extra: "+₹0",
                  },
                  {
                    id: "A3" as const,
                    label: "A3",
                    dims: "29.7 x 42.0 cm",
                    extra: "+₹200",
                  },
                  {
                    id: "A2" as const,
                    label: "A2",
                    dims: "42.0 x 59.4 cm",
                    extra: "+₹500",
                  },
                ].map((s) => {
                  const isSelected = selectedSize === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setSelectedSize(s.id)}
                      className={`p-3 text-left border-2 transition-all cursor-pointer ${
                        isSelected
                          ? "bg-yellow-400 text-neutral-950 border-yellow-400 font-bold shadow-lg"
                          : "bg-neutral-900 text-neutral-300 border-neutral-700 hover:border-neutral-500"
                      }`}
                    >
                      <div className="text-base font-black font-mono">
                        {s.label}
                      </div>
                      <div
                        className={`text-[10px] font-mono mt-0.5 ${isSelected ? "text-neutral-900" : "text-neutral-400"}`}
                      >
                        {s.dims}
                      </div>
                      <div
                        className={`text-[11px] font-mono mt-1 font-bold ${isSelected ? "text-neutral-950" : "text-emerald-400"}`}
                      >
                        {s.extra}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Framing Options */}
            <div className="space-y-3">
              <label className="text-xs font-mono uppercase text-neutral-400 tracking-wider flex justify-between">
                <span>2. Choose Frame Style</span>
                <span className="text-emerald-400 font-bold">
                  Active: {selectedFrame}
                </span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {[
                  {
                    id: "Unframed" as const,
                    label: "Unframed Print",
                    sub: "Rolled in protective tube",
                    extra: "+₹0",
                  },
                  {
                    id: "Matte Black" as const,
                    label: "Matte Black Frame",
                    sub: "Clean museum finish",
                    extra: "+₹250",
                  },
                  {
                    id: "Crystal Acrylic" as const,
                    label: "Crystal Acrylic Frame",
                    sub: "Optically clear float glass",
                    extra: "+₹550",
                  },
                  {
                    id: "Hazmat Yellow" as const,
                    label: "Hazmat Yellow Frame",
                    sub: "Industrial powder coat",
                    extra: "+₹400",
                  },
                ].map((f) => {
                  const isSelected = selectedFrame === f.id;
                  return (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setSelectedFrame(f.id)}
                      className={`p-3 text-left border-2 transition-all cursor-pointer ${
                        isSelected
                          ? "bg-emerald-600 text-white border-emerald-400 font-bold shadow-lg"
                          : "bg-neutral-900 text-neutral-300 border-neutral-700 hover:border-neutral-500"
                      }`}
                    >
                      <div className="text-sm font-bold font-mono flex items-center justify-between">
                        <span>{f.label}</span>
                        {isSelected && <Check className="w-4 h-4 text-white" />}
                      </div>
                      <div
                        className={`text-[10px] font-mono mt-1 ${isSelected ? "text-emerald-100" : "text-neutral-400"}`}
                      >
                        {f.sub}
                      </div>
                      <div
                        className={`text-xs font-mono font-bold mt-1.5 ${isSelected ? "text-yellow-300" : "text-yellow-400"}`}
                      >
                        {f.extra}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Price Box & Add to Cart */}
            <div className="bg-neutral-900 border border-neutral-800 p-5 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-[10px] font-mono text-neutral-400 uppercase block">
                    TOTAL ESTIMATE
                  </span>
                  <div className="text-3xl font-black font-mono text-white">
                    ₹{totalPrice}
                    <span className="text-xs text-neutral-400 font-normal ml-2 font-sans">
                      (₹{unitPrice} per poster)
                    </span>
                  </div>
                </div>

                {/* Quantity */}
                <div className="flex items-center border border-neutral-700 bg-neutral-950 font-mono text-sm">
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                    className="px-3 py-1.5 hover:bg-neutral-800 text-white font-bold cursor-pointer"
                  >
                    -
                  </button>
                  <span className="px-4 py-1.5 text-yellow-400 font-bold">
                    {quantity}
                  </span>
                  <button
                    type="button"
                    onClick={() => setQuantity((q) => q + 1)}
                    className="px-3 py-1.5 hover:bg-neutral-800 text-white font-bold cursor-pointer"
                  >
                    +
                  </button>
                </div>
              </div>

              {/* Add to Cart Button */}
              <button
                type="button"
                onClick={handleAddToCart}
                className="w-full py-3.5 bg-yellow-400 hover:bg-yellow-300 text-neutral-950 font-black text-sm uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
              >
                <span>🧪 Add to Batch (Cart) • ₹{totalPrice}</span>
              </button>

              {addedNotice && (
                <div className="bg-emerald-950 border border-emerald-500 p-2.5 text-center text-xs font-mono text-emerald-300 flex items-center justify-center gap-2">
                  <Check className="w-4 h-4 text-emerald-400" />
                  Specimen staged in your Batch Queue! Click &quot;Batch Queue&quot; above
                  or view cart.
                </div>
              )}
            </div>

            {/* Quality Badges */}
            <div className="grid grid-cols-2 gap-3 text-[11px] font-mono text-neutral-400 pt-2 border-t border-neutral-800">
              <div className="flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-400" />
                <span>300 GSM Archival Matte</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="w-4 h-4 text-yellow-400" />
                <span>Reinforced Lab Tube Delivery</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}
