import { describe, expect, it } from "vitest";
import {
  createOrderSchema,
  listOrdersQuerySchema,
  updateOrderSchema,
} from "./orders";

const cartLine = {
  id: "p1",
  title: "Baleada",
  price: 45,
  subtotal: 90,
  quantity: 2,
};

describe("createOrderSchema", () => {
  it("accepts the current cart checkout payload", () => {
    const parsed = createOrderSchema.safeParse({
      price: 90,
      products: [cartLine],
      customerName: "Ana",
    });
    expect(parsed.success).toBe(true);
  });

  it("accepts the current POS register payload", () => {
    const parsed = createOrderSchema.safeParse({
      price: 120,
      products: [{ ...cartLine, optionTitle: "Grande", quantity: 2 }],
      customerName: "",
      amountPaid: 200,
      changeGiven: 80,
      notes: "sin cebolla",
      status: "paid",
      source: "register",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects empty products, bad quantities and unknown fields", () => {
    expect(createOrderSchema.safeParse({ products: [] }).success).toBe(false);
    expect(
      createOrderSchema.safeParse({
        products: [{ id: "p1", quantity: 0 }],
      }).success
    ).toBe(false);
    expect(
      createOrderSchema.safeParse({
        products: [{ id: "p1", quantity: 1.5 }],
      }).success
    ).toBe(false);
    expect(
      createOrderSchema.safeParse({
        products: [cartLine],
        userEmail: "spoof@example.com",
      }).success
    ).toBe(false);
  });
});

describe("updateOrderSchema", () => {
  it("accepts a bare status string and a status object", () => {
    expect(updateOrderSchema.safeParse("cancelled").success).toBe(true);
    expect(updateOrderSchema.safeParse({ status: "paid" }).success).toBe(true);
  });

  it("accepts the POS edit payload (incl. legacy price field)", () => {
    const parsed = updateOrderSchema.safeParse({
      price: 120,
      products: [cartLine],
      customerName: "Ana",
      amountPaid: 200,
      changeGiven: 80,
      notes: "",
    });
    expect(parsed.success).toBe(true);
  });

  it("rejects empty objects and negative amounts", () => {
    expect(updateOrderSchema.safeParse({}).success).toBe(false);
    expect(
      updateOrderSchema.safeParse({ amountPaid: -5 }).success
    ).toBe(false);
  });
});

describe("listOrdersQuerySchema", () => {
  it("accepts known params and coerces limit", () => {
    const parsed = listOrdersQuerySchema.safeParse({
      source: "register",
      limit: "40",
      open: "true",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.limit).toBe(40);
  });

  it("rejects non-numeric limit and unknown params", () => {
    expect(listOrdersQuerySchema.safeParse({ limit: "abc" }).success).toBe(false);
    expect(listOrdersQuerySchema.safeParse({ admin: "1" }).success).toBe(false);
  });
});
