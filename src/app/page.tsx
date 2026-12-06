"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { POSTER_CATEGORIES } from "@/data";
import { getPosterImages } from "@/lib";
import { PosterImage } from "@/components/product";
import { Search, Sparkles } from "lucide-react";
import type { Poster } from "@/data";
import { StoreNavigationMenu } from "@/components/layout";

export default function Home() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("All");
  // null while the catalog is loading: show skeleton cards, never placeholder posters.
  const [posters, setPosters] = useState<Poster[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    fetch("/api/posters")
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        return response.json();
      })
      .then((data: unknown) => setPosters(Array.isArray(data) ? (data as Poster[]) : []))
      .catch(() => {
        setLoadFailed(true);
        setPosters([]);
      });
  }, []);

  // Only show categories that currently have posters.
  const categories = [
    "All",
    ...POSTER_CATEGORIES.filter((category) => (posters ?? []).some((poster) => poster.category === category)),
  ];

  // Filter posters based on search input and selected category tab
  const filteredPosters = (posters ?? []).filter((poster) => {
    const matchesSearch =
      poster.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      poster.chemicalCode.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory =
      selectedCategory === "All" || poster.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 font-sans pb-20">
      {/* 1. Header with Periodic Table Logo */}
      <header className="sticky top-0 z-40 bg-neutral-950/90 backdrop-blur-md border-b border-neutral-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row items-center justify-between gap-4">
          {/* Logo: [W]allfy [Ar]ts periodic tiles */}
          <Link href="/" className="flex items-center gap-1.5 group">
            <div className="w-10 h-10 bg-emerald-900 border-2 border-emerald-500 flex flex-col justify-between p-0.5 text-center font-mono">
              <span className="text-[8px] text-emerald-300 leading-none text-left">
                74
              </span>
              <span className="text-lg font-bold text-white leading-none">
                W
              </span>
              <span className="text-[6px] text-emerald-300 uppercase leading-none">
                Tungsten
              </span>
            </div>
            <span className="text-xl font-black uppercase text-white tracking-wide">
              allfy
            </span>

            <div className="w-10 h-10 bg-emerald-900 border-2 border-emerald-500 flex flex-col justify-between p-0.5 text-center font-mono ml-1.5">
              <span className="text-[8px] text-emerald-300 leading-none text-left">
                18
              </span>
              <span className="text-lg font-bold text-white leading-none">
                Ar
              </span>
              <span className="text-[6px] text-emerald-300 uppercase leading-none">
                Argon
              </span>
            </div>
            <span className="text-xl font-black uppercase text-white tracking-wide">
              ts
            </span>
          </Link>

          {/* Tagline / Purity badge */}
          <div className="flex items-center gap-3 font-mono text-xs">
            <span className="px-2.5 py-1 bg-yellow-400/10 text-yellow-400 border border-yellow-400/30 font-bold uppercase">
              ⚠️ HAZMAT LAB
            </span>
            <span className="text-neutral-400 hidden sm:inline">
              Lab Grade · 300 GSM
            </span>
            <StoreNavigationMenu />
          </div>
        </div>
      </header>

      {/* 2. Hero Section */}
      <section className="max-w-6xl mx-auto px-4 py-12 text-center space-y-4">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-emerald-950/60 border border-emerald-500/40 text-emerald-300 text-xs font-mono uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
          Museum Grade Archival Posters
        </div>
        <h1 className="text-4xl md:text-6xl font-black tracking-tight text-white uppercase">
          Pure. Precise. <span className="text-yellow-400">Printed.</span>
        </h1>
        <p className="text-neutral-400 max-w-xl mx-auto text-sm md:text-base">
          Heavyweight matte prints inspired by the New Mexico desert and the
          laboratory. Hand-framed with a glass or fiber front and shipped in padded boxes.
        </p>

        {/* 3. Search and Category Filter Controls */}
        <div className="pt-6 max-w-2xl mx-auto space-y-4">
          {/* Search Box */}
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-neutral-500" />
            <input
              type="text"
              placeholder="Search by poster title or chemical code (e.g. HE-991)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-neutral-900 border border-neutral-800 text-white pl-10 pr-4 py-2.5 text-sm font-mono placeholder:text-neutral-600 focus:outline-none focus:border-yellow-400 transition-colors"
            />
          </div>

          {/* Category Tabs */}
          <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`px-3 py-1.5 text-xs font-mono uppercase tracking-wider transition-all border ${
                  selectedCategory === cat
                    ? "bg-yellow-400 text-neutral-950 border-yellow-400 font-bold"
                    : "bg-neutral-900 text-neutral-400 border-neutral-800 hover:border-neutral-700"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Poster Gallery Grid */}
      <section className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between border-b border-neutral-800 pb-3 mb-6">
          <h2 className="text-xs font-mono uppercase tracking-widest text-emerald-400 flex items-center gap-2">
            <span>🧪</span> Catalog Inventory
            {posters && ` (${filteredPosters.length} Specimens)`}
          </h2>
          <span className="text-[10px] font-mono text-neutral-500 uppercase">
            Available in A4, A3, A2
          </span>
        </div>

        {posters === null ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6" aria-busy="true" aria-label="Loading posters">
            {Array.from({ length: 6 }, (_, index) => (
              <div key={index} className="bg-neutral-900 border border-neutral-800 animate-pulse">
                <div className="aspect-square bg-neutral-800/70 border-b border-neutral-800" />
                <div className="p-4 space-y-3">
                  <div className="h-2.5 w-20 bg-neutral-800" />
                  <div className="h-4 w-3/4 bg-neutral-800" />
                  <div className="h-3 w-full bg-neutral-800/70" />
                  <div className="pt-3 border-t border-neutral-800/80 flex items-center justify-between">
                    <div className="h-6 w-16 bg-neutral-800" />
                    <div className="h-8 w-32 bg-neutral-800" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : filteredPosters.length === 0 ? (
          <div className="text-center py-20 border border-dashed border-neutral-800">
            <p className="font-mono text-neutral-400 text-sm">
              {loadFailed
                ? "Couldn't load the catalog. Please refresh the page."
                : "No chemical specimens match your query."}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6">
            {filteredPosters.map((poster) => (
              <article
                key={poster.id}
                className="relative bg-neutral-900 border border-neutral-800 flex flex-col justify-between group hover:border-emerald-500/80 transition-all duration-300"
              >
                {/* Poster Image Container */}
                <div className="relative aspect-square overflow-hidden bg-neutral-950 border-b border-neutral-800">
                  <PosterImage
                    src={getPosterImages(poster)[0]}
                    alt={poster.title}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 opacity-90 group-hover:opacity-100"
                  />
                  {/* Second photo fades in on hover, like most marketplaces */}
                  {getPosterImages(poster)[1] && (
                    <PosterImage
                      src={getPosterImages(poster)[1]}
                      alt=""
                      aria-hidden
                      showPlaceholder={false}
                      fill
                      sizes="(max-width: 640px) 100vw, (max-width: 768px) 50vw, 33vw"
                      className="w-full h-full object-cover opacity-0 transition-opacity duration-500 group-hover:opacity-100"
                    />
                  )}
                  {getPosterImages(poster).length > 1 && (
                    <span className="absolute bottom-2 right-2 bg-neutral-950/85 px-1.5 py-0.5 font-mono text-[10px] text-neutral-300">
                      {getPosterImages(poster).length} photos
                    </span>
                  )}
                  {/* Periodic Element Tag Top Left */}
                  <div className="absolute top-2 left-2 w-9 h-9 bg-neutral-950/90 border border-emerald-400/80 flex flex-col justify-between p-0.5 text-center font-mono shadow-lg">
                    <span className="text-[7px] text-emerald-300 leading-none text-left">
                      {poster.atomicNumber}
                    </span>
                    <span className="text-xs font-bold text-white leading-none">
                      {poster.elementSymbol}
                    </span>
                    <span className="text-[5px] text-emerald-300 uppercase leading-none">
                      {poster.purity}
                    </span>
                  </div>

                  {/* Batch Code Top Right */}
                  <div className="absolute top-2 right-2 px-1.5 py-0.5 bg-neutral-950/80 border border-neutral-700 text-[10px] font-mono text-yellow-400">
                    {poster.chemicalCode}
                  </div>
                </div>

                {/* Poster Info */}
                <div className="p-4 flex flex-col flex-1 justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider mb-1">
                      {poster.category}
                    </div>
                    <h3 className="font-bold text-white text-base group-hover:text-yellow-400 transition-colors line-clamp-1">
                      {poster.title}
                    </h3>
                    <p className="text-xs text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                      {poster.description}
                    </p>
                  </div>

                  {/* Pricing and Action */}
                  <div className="pt-3 border-t border-neutral-800/80 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] font-mono text-neutral-500 block">
                        STARTING AT
                      </span>
                      <span className="text-lg font-bold font-mono text-white">
                        ₹{poster.basePrice}
                      </span>
                    </div>

                    {/* The button's link is stretched over the whole card, so clicking anywhere on the tile opens the poster. */}
                    <Link
                      href={`/posters/${poster.slug}`}
                      aria-label={`Configure ${poster.title}`}
                      className="px-3.5 py-2 bg-yellow-400 hover:bg-yellow-300 group-hover:bg-yellow-300 text-neutral-950 font-bold text-xs uppercase tracking-wider transition-colors inline-block text-center after:absolute after:inset-0 after:content-['']"
                    >
                      Configure Specs →
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
