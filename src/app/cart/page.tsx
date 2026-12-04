"use client";

import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/store";
import { getPosterImageUrl, isUploadedPosterImage } from "@/lib";
import { StoreNavigationMenu } from "@/components/layout";
import {
  Trash2,
  ArrowLeft,
  ArrowRight,
  ShoppingBag,
  ShieldCheck,
  Truck,
} from "lucide-react";

export default function CartPage() {
  const { items, updateQuantity, removeItem, getSubtotal } = useCartStore();

  const subtotal = getSubtotal();

  return (
    <main className="min-h-screen bg-neutral-950 text-neutral-100 font-sans pb-24">
      {/* Top Header */}
      <header className="sticky top-0 z-40 bg-neutral-950/90 backdrop-blur-md border-b border-neutral-800">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-mono text-neutral-400 hover:text-yellow-400 uppercase tracking-wider transition-colors"
          >
            <ArrowLeft className="w-4 h-4" /> Return to Catalog
          </Link>
          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-mono font-bold uppercase text-yellow-400 sm:inline">
              🧪 Batch Queue Review
            </span>
            <StoreNavigationMenu />
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto px-4 py-10">
        <h1 className="text-3xl font-black uppercase tracking-tight text-white mb-2">
          Your Chemical <span className="text-yellow-400">Specimen Batch</span>
        </h1>
        <p className="text-xs font-mono text-neutral-400 mb-8">
          Review your selected dimensions, frames, and packaging before final
          synthesis.
        </p>

        {items.length === 0 ? (
          <div className="text-center py-24 border border-dashed border-neutral-800 space-y-4">
            <ShoppingBag className="w-16 h-16 text-neutral-700 mx-auto" />
            <h2 className="text-lg font-bold text-white font-mono">
              Your batch queue is empty
            </h2>
            <p className="text-neutral-500 text-xs max-w-sm mx-auto">
              You have not staged any chemical prints yet. Head back to the
              gallery to pick your specimens.
            </p>
            <Link
              href="/"
              className="inline-block mt-4 px-6 py-3 bg-yellow-400 hover:bg-yellow-300 text-neutral-950 font-black text-xs uppercase tracking-wider transition-colors"
            >
              Browse Catalog Gallery →
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-10 items-start">
            {/* Left 2 Columns: Items List */}
            <div className="lg:col-span-2 space-y-4">
              {items.map((item) => (
                <div
                  key={item.id}
                  className="bg-neutral-900 border border-neutral-800 p-5 flex flex-col sm:flex-row gap-5 items-start sm:items-center justify-between"
                >
                  <div className="flex gap-4 items-center">
                    <Image
                      src={getPosterImageUrl(item.imageUrl)}
                      unoptimized={isUploadedPosterImage(getPosterImageUrl(item.imageUrl))}
                      alt={item.title}
                      width={80}
                      height={104}
                      className="object-cover border border-neutral-800 shrink-0"
                    />
                    <div>
                      <span className="text-[10px] font-mono text-yellow-400 uppercase font-bold">
                        {item.chemicalCode}
                      </span>
                      <h3 className="font-bold text-white text-base mt-0.5">
                        {item.title}
                      </h3>
                      <div className="text-xs font-mono text-emerald-400 mt-1">
                        Size: {item.size} • Frame: {item.frame}
                      </div>
                      <div className="text-sm font-mono text-white font-bold mt-2">
                        ₹{item.unitPrice} each
                      </div>
                    </div>
                  </div>

                  {/* Quantity & Delete */}
                  <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-neutral-800">
                    <div className="flex items-center border border-neutral-700 bg-neutral-950 font-mono text-xs">
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                        className="px-3 py-1 hover:bg-neutral-800 text-neutral-300 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-3 text-white font-bold">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        className="px-3 py-1 hover:bg-neutral-800 text-neutral-300 cursor-pointer"
                      >
                        +
                      </button>
                    </div>

                    <div className="text-right">
                      <div className="text-base font-mono font-black text-yellow-400">
                        ₹{item.unitPrice * item.quantity}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeItem(item.id)}
                        className="text-[11px] font-mono text-neutral-500 hover:text-red-400 transition-colors inline-flex items-center gap-1 mt-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Right Column: Order Summary */}
            <div className="bg-neutral-900 border border-neutral-800 p-6 space-y-6">
              <h2 className="text-sm font-mono uppercase text-emerald-400 font-bold tracking-wider border-b border-neutral-800 pb-3">
                Order Summary
              </h2>

              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between text-neutral-400">
                  <span>
                    Subtotal ({items.reduce((acc, i) => acc + i.quantity, 0)}{" "}
                    prints)
                  </span>
                  <span className="text-white font-bold">₹{subtotal}</span>
                </div>
                <div className="flex justify-between text-neutral-400">
                  <span>Reinforced Lab Packaging</span>
                  <span className="text-emerald-400 font-bold">FREE</span>
                </div>
                <div className="flex justify-between text-neutral-400">
                  <span>Express Courier Dispatch</span>
                  <span className="text-emerald-400 font-bold">FREE</span>
                </div>
                <div className="pt-3 border-t border-neutral-800 flex justify-between text-sm">
                  <span className="text-white uppercase font-bold">
                    Total Bill
                  </span>
                  <span className="text-yellow-400 font-black text-xl">
                    ₹{subtotal}
                  </span>
                </div>
              </div>

              <Link
                href="/checkout"
                className="w-full py-4 bg-yellow-400 hover:bg-yellow-300 text-neutral-950 font-black text-sm uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>

              <div className="space-y-2 pt-2 border-t border-neutral-800 text-[11px] font-mono text-neutral-400">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-4 h-4 text-emerald-400" />
                  <span>300 GSM Archival Acid-Free Matte</span>
                </div>
                <div className="flex items-center gap-2">
                  <Truck className="w-4 h-4 text-yellow-400" />
                  <span>Heavyweight Tube with Seal of Purity</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
