import { ActionTypes, CartItemType, CartType } from "@/types/types";
import { create } from "zustand";
import { persist } from "zustand/middleware";

const INITIAL_STATE = {
  products: [],
  totalItems: 0,
  totalPrice: 0,
};

export const itemKey = (item: CartItemType) =>
  item.optionTitle ? `${item.id}-${item.optionTitle}` : item.id;

/**
 * Totals are ALWAYS derived from the lines — never maintained as separate
 * increments (the old approach drifted permanently if state was partial).
 */
const withDerivedTotals = (products: CartItemType[]): CartType => ({
  products,
  totalItems: products.reduce(
    (sum, product) => sum + (Number(product.quantity) || 0),
    0
  ),
  totalPrice: products.reduce(
    (sum, product) => sum + (Number(product.subtotal) || 0),
    0
  ),
});

const normalizeItem = (item: CartItemType): CartItemType => {
  const price = Number(item.price);
  const quantity = Number(item.quantity);
  const safePrice = Number.isFinite(price) && price >= 0 ? price : 0;
  const safeQuantity =
    Number.isFinite(quantity) && quantity > 0 ? Math.floor(quantity) : 1;

  return {
    ...item,
    price: safePrice,
    quantity: safeQuantity,
    // Subtotal is always unit x quantity — never accumulated incrementally.
    subtotal: safePrice * safeQuantity,
  };
};

const sanitizePersistedLine = (value: unknown): CartItemType | null => {
  if (!value || typeof value !== "object") return null;
  const line = value as Record<string, unknown>;
  if (typeof line.id !== "string" || !line.id) return null;

  const quantity = Number(line.quantity);
  const price = Number(line.price);
  if (!Number.isFinite(quantity) || quantity < 1) return null;
  if (!Number.isFinite(price) || price < 0) return null;

  return normalizeItem({
    id: line.id,
    title: typeof line.title === "string" ? line.title : "",
    img: typeof line.img === "string" ? line.img : undefined,
    price,
    quantity: Math.floor(quantity),
    subtotal: price * Math.floor(quantity),
    ...(typeof line.optionTitle === "string" && line.optionTitle
      ? { optionTitle: line.optionTitle }
      : {}),
  });
};

/**
 * Persist migration (v0 → v1): recompute totals from lines and drop any
 * line that cannot be trusted. Prices are display-only — checkout is
 * re-priced by the server (Phase 03).
 */
export const migrateCartState = (persistedState: unknown): CartType => {
  const products =
    persistedState &&
    typeof persistedState === "object" &&
    Array.isArray((persistedState as { products?: unknown }).products)
      ? (persistedState as { products: unknown[] }).products.flatMap(
          (line) => {
            const sanitized = sanitizePersistedLine(line);
            return sanitized ? [sanitized] : [];
          }
        )
      : [];

  return withDerivedTotals(products);
};

export const useCartStore = create<CartType & ActionTypes>()(
  persist(
    (set, get) => ({
      ...INITIAL_STATE,
      addToCart(item) {
        const normalized = normalizeItem(item);
        const products = get().products;
        const key = itemKey(normalized);
        const existing = products.find((product) => itemKey(product) === key);

        const nextProducts = existing
          ? products.map((product) =>
              itemKey(product) === key
                ? {
                    ...product,
                    quantity: product.quantity + normalized.quantity,
                    // Keep the line's original unit price; subtotal is
                    // recomputed, never old-subtotal + new-subtotal.
                    subtotal:
                      product.price *
                      (product.quantity + normalized.quantity),
                  }
                : product
            )
          : [...products, normalized];

        set(withDerivedTotals(nextProducts));
      },
      clearCart: () => set({ ...INITIAL_STATE }),
      removeFromCart(item) {
        const key = itemKey(item);
        set(
          withDerivedTotals(
            get().products.filter((product) => itemKey(product) !== key)
          )
        );
      },
      plusOne(item) {
        const key = itemKey(item);
        set(
          withDerivedTotals(
            get().products.map((product) => {
              if (itemKey(product) !== key) return product;
              const quantity = (Number(product.quantity) || 0) + 1;
              return {
                ...product,
                quantity,
                subtotal: product.price * quantity,
              };
            })
          )
        );
      },
      minusOne(item) {
        const key = itemKey(item);
        set(
          withDerivedTotals(
            get().products.flatMap((product) => {
              if (itemKey(product) !== key) return [product];
              const quantity = (Number(product.quantity) || 0) - 1;
              return quantity > 0
                ? [
                    {
                      ...product,
                      quantity,
                      subtotal: product.price * quantity,
                    },
                  ]
                : [];
            })
          )
        );
      },
    }),
    {
      name: "cart",
      skipHydration: true,
      version: 1,
      migrate: (persistedState) =>
        migrateCartState(persistedState) as CartType & ActionTypes,
      // Runs on EVERY rehydrate (migrate only fires on version mismatch):
      // recompute totals and drop unusable lines even from a corrupt v1 blob.
      merge: (persistedState, currentState) => ({
        ...currentState,
        ...migrateCartState(persistedState),
      }),
    }
  )
);
