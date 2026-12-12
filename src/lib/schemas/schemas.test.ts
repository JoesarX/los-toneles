import { describe, expect, it } from "vitest";
import { cashSessionActionSchema } from "./admin";
import { createCommentSchema } from "./comments";
import { createProductSchema, updateProductSchema } from "./products";

const validComment = {
  title: "Bueno",
  comment: "Muy rico todo.",
  ratingWeb: 5,
  ratingFood: 4,
};

describe("createCommentSchema", () => {
  it("accepts a valid comment and trims strings", () => {
    const parsed = createCommentSchema.safeParse({
      ...validComment,
      title: "  Bueno  ",
    });
    expect(parsed.success).toBe(true);
    if (parsed.success) expect(parsed.data.title).toBe("Bueno");
  });

  it("rejects a forged userEmail (strict mode)", () => {
    const parsed = createCommentSchema.safeParse({
      ...validComment,
      userEmail: "victim@example.com",
    });
    expect(parsed.success).toBe(false);
  });

  it("rejects out-of-range and non-integer ratings", () => {
    expect(
      createCommentSchema.safeParse({ ...validComment, ratingWeb: 7 }).success
    ).toBe(false);
    expect(
      createCommentSchema.safeParse({ ...validComment, ratingFood: 0 }).success
    ).toBe(false);
    expect(
      createCommentSchema.safeParse({ ...validComment, ratingWeb: 4.5 }).success
    ).toBe(false);
  });

  it("rejects empty and overlong text", () => {
    expect(
      createCommentSchema.safeParse({ ...validComment, title: "   " }).success
    ).toBe(false);
    expect(
      createCommentSchema.safeParse({
        ...validComment,
        comment: "x".repeat(1001),
      }).success
    ).toBe(false);
  });
});

const validProduct = {
  title: "Baleada",
  desc: "Con frijoles y queso.",
  price: 45,
  catSlug: "Comida",
  img: null,
  isFeatured: false,
  isVisible: true,
  isSoldOut: false,
  options: [{ title: "Grande", additionalPrice: 60 }],
};

describe("createProductSchema", () => {
  it("accepts a valid product with options", () => {
    expect(createProductSchema.safeParse(validProduct).success).toBe(true);
  });

  it("accepts price 0 for options-only products", () => {
    expect(
      createProductSchema.safeParse({ ...validProduct, price: 0 }).success
    ).toBe(true);
  });

  it("rejects negative price and unknown fields", () => {
    expect(
      createProductSchema.safeParse({ ...validProduct, price: -1 }).success
    ).toBe(false);
    expect(
      createProductSchema.safeParse({ ...validProduct, isAdmin: true }).success
    ).toBe(false);
  });

  it("rejects malformed options", () => {
    expect(
      createProductSchema.safeParse({
        ...validProduct,
        options: [{ title: "X", additionalPrice: -5 }],
      }).success
    ).toBe(false);
  });
});

describe("updateProductSchema", () => {
  it("accepts single-flag toggles from the admin list", () => {
    expect(updateProductSchema.safeParse({ isVisible: false }).success).toBe(
      true
    );
  });

  it("rejects an empty update", () => {
    expect(updateProductSchema.safeParse({}).success).toBe(false);
  });
});

describe("cashSessionActionSchema", () => {
  it("accepts open with startingCash and close with endingCash", () => {
    expect(
      cashSessionActionSchema.safeParse({
        action: "open",
        startingCash: 500,
      }).success
    ).toBe(true);
    expect(
      cashSessionActionSchema.safeParse({
        action: "close",
        endingCash: 1200,
        notes: "cierre ok",
      }).success
    ).toBe(true);
  });

  it("rejects close without endingCash and unknown actions", () => {
    expect(
      cashSessionActionSchema.safeParse({ action: "close" }).success
    ).toBe(false);
    expect(
      cashSessionActionSchema.safeParse({ action: "steal" }).success
    ).toBe(false);
    expect(
      cashSessionActionSchema.safeParse({
        action: "open",
        startingCash: -10,
      }).success
    ).toBe(false);
  });
});
