import { create } from "zustand";
import { persist } from "zustand/middleware";

export interface CartItem {
  id: string; // e.g. "i-am-the-danger-A3-Matte Black"
  posterId: string;
  title: string;
  slug: string;
  imageUrl: string;
  chemicalCode: string;
  size: "A4" | "A3" | "A2";
  frame: "Unframed" | "Matte Black" | "Crystal Acrylic" | "Hazmat Yellow";
  unitPrice: number;
  quantity: number;
}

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
        const id = `${newItem.posterId}-${newItem.size}-${newItem.frame}`;
        const existing = get().items.find((item) => item.id === id);

        if (existing) {
          set({
            items: get().items.map((item) =>
              item.id === id
                ? { ...item, quantity: item.quantity + newItem.quantity }
                : item,
            ),
            isOpen: true, // Automatically slide open the cart drawer!
          });
        } else {
          set({
            items: [...get().items, { ...newItem, id }],
            isOpen: true,
          });
        }
      },

      removeItem: (id) => {
        set({ items: get().items.filter((item) => item.id !== id) });
      },

      updateQuantity: (id, quantity) => {
        if (quantity <= 0) {
          get().removeItem(id);
          return;
        }
        set({
          items: get().items.map((item) =>
            item.id === id ? { ...item, quantity } : item,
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
    },
  ),
);
