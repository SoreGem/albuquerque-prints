import { create } from "zustand";
import { persist } from "zustand/middleware";
import { POSTER_COVERS } from "@/data";
import type { CartItem } from "@/types";
export type { CartItem } from "@/types";

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
  /**
   * Tracking code of an unpaid order whose items were put back in the cart to
   * pay again. Placing the new order cancels that one.
   */
  retryOf: string | null;
  /** Order lines may hold an old frame name, so `frame` is any string here; those lines are skipped. */
  restoreOrder: (items: (Omit<CartItem, "id" | "frame"> & { frame: string })[], trackingCode: string) => void;
  openCart: () => void;
  closeCart: () => void;
  addItem: (item: Omit<CartItem, "id">) => void;
  removeItem: (id: string) => void;
  updateQuantity: (id: string, quantity: number) => void;
  clearCart: () => void;
  getTotalItems: () => number;
  getSubtotal: () => number;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      isOpen: false,
      retryOf: null,

      restoreOrder: (orderItems, trackingCode) => {
        const merged = new Map<string, CartItem>();
        for (const item of orderItems) {
          // Orders from before glass/fiber covers hold old frame names that can't be bought now.
          if (!(POSTER_COVERS as readonly string[]).includes(item.frame)) continue;
          const frame = item.frame as CartItem["frame"];
          const id = `${item.posterId}-${item.size}-${frame}`;
          const existing = merged.get(id);
          const quantity = Math.max(1, Math.floor(item.quantity));
          merged.set(
            id,
            existing
              ? { ...existing, quantity: existing.quantity + quantity }
              : {
                  id,
                  posterId: item.posterId,
                  title: item.title,
                  slug: item.slug,
                  imageUrl: item.imageUrl,
                  chemicalCode: item.chemicalCode,
                  size: item.size,
                  frame,
                  unitPrice: item.unitPrice,
                  quantity,
                },
          );
        }
        set({ items: [...merged.values()], retryOf: trackingCode, isOpen: false });
      },

      openCart: () => set({ isOpen: true }),
      closeCart: () => set({ isOpen: false }),

      addItem: (newItem) => {
        const safeQuantity = Math.max(1, Math.floor(newItem.quantity));
        const id = `${newItem.posterId}-${newItem.size}-${newItem.frame}`;
        const existing = get().items.find((item) => item.id === id);

        if (existing) {
          set({
            items: get().items.map((item) =>
              item.id === id
                ? { ...item, quantity: item.quantity + safeQuantity }
                : item,
            ),
            isOpen: true,
          });
        } else {
          set({
            items: [...get().items, { ...newItem, id, quantity: safeQuantity }],
            isOpen: true,
          });
        }
      },

      removeItem: (id) => {
        set({ items: get().items.filter((item) => item.id !== id) });
      },

      updateQuantity: (id, quantity) => {
        if (!Number.isFinite(quantity) || quantity <= 0) {
          get().removeItem(id);
          return;
        }
        const safeQuantity = Math.floor(quantity);
        if (safeQuantity < 1) {
          get().removeItem(id);
          return;
        }
        set({
          items: get().items.map((item) =>
            item.id === id ? { ...item, quantity: safeQuantity } : item,
          ),
        });
      },

      clearCart: () => set({ items: [], retryOf: null }),

      getTotalItems: () => {
        return get().items.reduce((total, item) => total + item.quantity, 0);
      },

      getSubtotal: () => {
        return get().items.reduce(
          (total, item) => total + item.unitPrice * item.quantity,
          0,
        );
      },
    }),
    {
      name: "albuquerque-cart-storage",
      merge: (persistedState, currentState) => {
        const persisted = persistedState as Partial<CartStore>;
        const items = Array.isArray(persisted.items)
          ? persisted.items
              .filter(
                (item) =>
                  item &&
                  typeof item.id === "string" &&
                  (POSTER_COVERS as readonly string[]).includes(item.frame) &&
                  Number.isFinite(item.unitPrice) &&
                  item.unitPrice >= 0 &&
                  Number.isFinite(item.quantity),
              )
              .map((item) => ({
                ...item,
                quantity: Math.max(1, Math.floor(item.quantity)),
              }))
          : [];

        return {
          ...currentState,
          ...persisted,
          items,
          isOpen: false,
        };
      },
    },
  ),
);
