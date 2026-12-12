import { describe, expect, it } from "vitest";
import { priceLinesFromProducts, type DbProductForPricing } from "./order-lines";

const product = (overrides: Partial<DbProductForPricing>): DbProductForPricing => ({
  id: "p1",
  title: "Baleada",
  img: "https://example.com/baleada.png",
  price: 45,
  isVisible: true,
  isSoldOut: false,
  options: [
    { title: "Normal", additionalPrice: 45 },
    { title: "Grande", additionalPrice: 60 },
  ],
  ...overrides,
});

describe("priceLinesFromProducts", () => {
  it("prices base-price lines when the DB row carries a Prisma Decimal", async () => {
    const { Prisma } = await import("@/generated/prisma/client");
    const result = priceLinesFromProducts(
      [product({ price: new Prisma.Decimal("45.10"), options: [] })],
      [{ id: "p1", quantity: 2 }],
      "online"
    );
    expect(result.ok && result.totalCents).toBe(9020);
  });

  it("prices lines from DB data and ignores client price/subtotal (tamper-proof)", () => {
    const result = priceLinesFromProducts(
      [product({})],
      [
        {
          id: "p1",
          quantity: 2,
          optionTitle: "Grande",
          // Tampered client values must not matter:
          price: 0.01,
          subtotal: 0.02,
          title: "GRATIS",
        },
      ],
      "online"
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.totalCents).toBe(12000);
      expect(result.lines[0].price).toBe(60);
      expect(result.lines[0].subtotal).toBe(120);
      expect(result.lines[0].title).toBe("Baleada");
    }
  });

  it("blocks free orders on options-only products without an optionTitle", () => {
    const result = priceLinesFromProducts(
      [product({ price: 0 })],
      [{ id: "p1", quantity: 1 }],
      "online"
    );
    expect(result.ok).toBe(false);
    // …but a priced base keeps the legacy fallback.
    const priced = priceLinesFromProducts(
      [product({ price: 45 })],
      [{ id: "p1", quantity: 1 }],
      "online"
    );
    expect(priced.ok).toBe(true);
  });

  it("uses base price with no option", () => {
    const result = priceLinesFromProducts(
      [product({ options: [] })],
      [{ id: "p1", quantity: 3 }],
      "online"
    );
    expect(result.ok && result.totalCents).toBe(13500);
  });

  it("rejects unknown products and unknown options", () => {
    expect(
      priceLinesFromProducts([product({})], [{ id: "nope", quantity: 1 }], "online").ok
    ).toBe(false);
    expect(
      priceLinesFromProducts(
        [product({})],
        [{ id: "p1", quantity: 1, optionTitle: "Nope" }],
        "online"
      ).ok
    ).toBe(false);
  });

  it("rejects invisible and sold-out products online, allows them for register edits", () => {
    const line = [{ id: "p1", quantity: 1 }];
    expect(priceLinesFromProducts([product({ isVisible: false })], line, "online").ok).toBe(false);
    expect(priceLinesFromProducts([product({ isSoldOut: true })], line, "online").ok).toBe(false);
    expect(priceLinesFromProducts([product({ isVisible: false })], line, "register").ok).toBe(true);
    expect(priceLinesFromProducts([product({ isSoldOut: true })], line, "register").ok).toBe(true);
  });

  it("sums multiple lines in cents without float drift", () => {
    const cheap = product({ id: "p2", title: "Agua", price: 0.1, options: [] });
    const result = priceLinesFromProducts(
      [product({ price: 0.2, options: [] }), cheap],
      [
        { id: "p1", quantity: 1 },
        { id: "p2", quantity: 1 },
      ],
      "online"
    );
    expect(result.ok && result.totalCents).toBe(30);
  });
});
