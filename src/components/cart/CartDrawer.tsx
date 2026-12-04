"use client";

import Link from "next/link";
import Image from "next/image";
import { useCartStore } from "@/store";
import { getPosterImageUrl, isUploadedPosterImage } from "@/lib";
import { X, Trash2, ShoppingBag, ArrowRight } from "lucide-react";

export default function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, getSubtotal } =
    useCartStore();
  if (!isOpen) return null;

  const subtotal = getSubtotal();

  return (
    <div className="fixed inset-0 z-50 overflow-hidden">
      {/* Dark overlay backdrop (clicking it closes the cart) */}
      <button
        type="button"
        aria-label="Close cart drawer"
        onClick={closeCart}
        className="absolute inset-0 bg-black/80 backdrop-blur-sm transition-opacity"
      />

      {/* Slide-over panel */}
      <div className="fixed inset-y-0 right-0 max-w-full flex pl-10">
        <aside className="w-screen max-w-md bg-neutral-950 border-l border-neutral-800 text-neutral-100 flex flex-col justify-between shadow-2xl">
          {/* Header */}
          <div className="p-5 border-b border-neutral-800 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-yellow-400 font-mono text-sm font-bold">
                🧪 BATCH QUEUE (CART)
              </span>
              <span className="text-xs font-mono text-neutral-500">
                ({items.length} items)
              </span>
            </div>
            <button
              onClick={closeCart}
              className="p-1 text-neutral-400 hover:text-white transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Items list */}
          <div className="flex-1 overflow-y-auto p-5 space-y-4">
            {items.length === 0 ? (
              <div className="text-center py-20 space-y-3">
                <ShoppingBag className="w-12 h-12 text-neutral-700 mx-auto" />
                <p className="text-neutral-400 font-mono text-sm">
                  Your batch queue is empty.
                </p>
                <p className="text-neutral-600 text-xs">
                  Return to the catalog to choose your prints.
                </p>
                <button
                  onClick={closeCart}
                  className="mt-4 px-4 py-2 bg-neutral-900 border border-neutral-800 hover:border-yellow-400 text-xs font-mono text-white transition-colors cursor-pointer"
                >
                  Browse Catalog →
                </button>
              </div>
            ) : (
              items.map((item) => (
                <div
                  key={item.id}
                  className="bg-neutral-900 border border-neutral-800 p-3.5 flex gap-3 items-center justify-between"
                >
                  <Image
                    src={getPosterImageUrl(item.imageUrl)}
                    unoptimized={isUploadedPosterImage(getPosterImageUrl(item.imageUrl))}
                    alt={item.title}
                    width={56}
                    height={72}
                    className="object-cover border border-neutral-800 shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <h4 className="text-sm font-bold text-white truncate">
                      {item.title}
                    </h4>
                    <div className="text-[11px] font-mono text-emerald-400 mt-0.5">
                      {item.size} • {item.frame}
                    </div>
                    <div className="text-xs font-mono text-yellow-400 font-bold mt-1">
                      ₹{item.unitPrice}
                    </div>
                  </div>

                  {/* Controls */}
                  <div className="flex flex-col items-end gap-2">
                    <button
                      onClick={() => removeItem(item.id)}
                      className="text-neutral-500 hover:text-red-400 transition-colors p-1 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>

                    <div className="flex items-center border border-neutral-700 bg-neutral-950 font-mono text-xs">
                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity - 1)
                        }
                        className="px-2 py-0.5 hover:bg-neutral-800 text-neutral-300 cursor-pointer"
                      >
                        -
                      </button>
                      <span className="px-2 text-white font-bold">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() =>
                          updateQuantity(item.id, item.quantity + 1)
                        }
                        className="px-2 py-0.5 hover:bg-neutral-800 text-neutral-300 cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Subtotal & Checkout */}
          {items.length > 0 && (
            <div className="p-5 border-t border-neutral-800 bg-neutral-900/50 space-y-4">
              <div className="flex justify-between items-center font-mono">
                <span className="text-xs text-neutral-400 uppercase">
                  Subtotal
                </span>
                <span className="text-2xl font-bold text-white">
                  ₹{subtotal}
                </span>
              </div>

              <div className="text-[10px] font-mono text-neutral-500 flex justify-between">
                <span>Shipping & Packaging</span>
                <span className="text-emerald-400">
                  FREE Laboratory Delivery
                </span>
              </div>

              <Link
                href="/checkout"
                onClick={closeCart}
                className="w-full py-3.5 bg-yellow-400 hover:bg-yellow-300 text-neutral-950 font-black text-sm uppercase tracking-wider transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <span>Proceed to Checkout</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
