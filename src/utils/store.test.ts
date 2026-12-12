import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { CartItemType } from "@/types/types";

const storage = new Map<string, string>();
vi.stubGlobal("localStorage", {
  getItem: (key: string) => storage.get(key) ?? null,
  setItem: (key: string, value: string) => void storage.set(key, value),
  removeItem: (key: string) => void storage.delete(key),
});

let useCartStore: typeof import("./store").useCartStore;
let migrateCartState: typeof import("./store").migrateCartState;

const line = (overrides: Partial<CartItemType>): CartItemType => ({
  id: "p1",
  title: "Baleada",
  price: 45,
  subtotal: 45,
  quantity: 1,
  ...overrides,
});

beforeAll(async () => {
  const store = await import("./store");
  useCartStore = store.useCartStore;
  migrateCartState = store.migrateCartState;
});

beforeEach(() => {
  useCartStore.getState().clearCart();
  storage.clear();
});

describe("cart store derived totals", () => {
  it("derives totals from lines on add and merge", () => {
    const store = useCartStore.getState();
    store.addToCart(line({ quantity: 2, subtotal: 90 }));
    store.addToCart(line({ id: "p2", title: "Pepsi", price: 25, subtotal: 25 }));

    let state = useCartStore.getState();
    expect(state.totalItems).toBe(3);
    expect(state.totalPrice).toBe(115);

    // Merging the same line keeps one line, unit price from the first add,
    // subtotal recomputed (not old + new subtotal mixing).
    store.addToCart(line({ quantity: 1, price: 999, subtotal: 999 }));
    state = useCartStore.getState();
    expect(state.products).toHaveLength(2);
    expect(state.products[0].quantity).toBe(3);
    expect(state.products[0].subtotal).toBe(135);
    expect(state.totalPrice).toBe(160);
  });

  it("plusOne/minusOne ignore stale caller items and recompute from state", () => {
    const store = useCartStore.getState();
    store.addToCart(line({ quantity: 2, subtotal: 90 }));

    // Caller passes a stale snapshot with a wrong subtotal:
    store.plusOne(line({ quantity: 2, subtotal: 9999 }));
    let state = useCartStore.getState();
    expect(state.products[0].quantity).toBe(3);
    expect(state.products[0].subtotal).toBe(135);
    expect(state.totalPrice).toBe(135);

    store.minusOne(line({ quantity: 1, subtotal: 1 }));
    store.minusOne(line({}));
    state = useCartStore.getState();
    expect(state.products[0].quantity).toBe(1);
    expect(state.totalItems).toBe(1);

    store.minusOne(line({}));
    state = useCartStore.getState();
    expect(state.products).toHaveLength(0);
    expect(state.totalItems).toBe(0);
    expect(state.totalPrice).toBe(0);
  });

  it("removeFromCart recomputes totals", () => {
    const store = useCartStore.getState();
    store.addToCart(line({}));
    store.addToCart(line({ id: "p2", price: 25, subtotal: 25 }));
    store.removeFromCart(line({}));
    const state = useCartStore.getState();
    expect(state.products).toHaveLength(1);
    expect(state.totalPrice).toBe(25);
  });
});

describe("migrateCartState (persist v0 → v1)", () => {
  it("recomputes totals from lines, ignoring persisted totals", () => {
    const migrated = migrateCartState({
      products: [line({ quantity: 2, subtotal: 12345 })],
      totalItems: 999,
      totalPrice: 999999,
    });
    expect(migrated.totalItems).toBe(2);
    expect(migrated.totalPrice).toBe(90);
  });

  it("drops unusable lines and survives garbage input", () => {
    const migrated = migrateCartState({
      products: [
        { id: "", quantity: 1, price: 10 },
        { id: "p2", quantity: -1, price: 10 },
        { id: "p3", quantity: 1, price: -5 },
        null,
        "junk",
        { id: "p4", title: "Tajadas", quantity: 1, price: 30, subtotal: 999 },
      ],
      totalItems: 42,
      totalPrice: 42,
    });
    expect(migrated.products.map((product) => product.id)).toEqual(["p4"]);
    expect(migrated.totalPrice).toBe(30);
    expect(migrateCartState(null).products).toEqual([]);
    expect(migrateCartState("junk").totalItems).toBe(0);
  });
});
