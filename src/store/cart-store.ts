import { create } from "zustand";
import { persist } from "zustand/middleware";
import { POSTER_COVERS } from "@/data";
import type { CartItem } from "@/types";
export type { CartItem } from "@/types";

interface CartStore {
  items: CartItem[];
  isOpen: boolean;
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

      clearCart: () => set({ items: [] }),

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
