import { describe, expect, it } from "vitest";
import {
  formatCents,
  formatMoney,
  fromCents,
  parseTenderInput,
  resolveUnitPriceCents,
  toCents,
} from "./money";

describe("toCents", () => {
  it("converts exact amounts", () => {
    expect(toCents(0)).toBe(0);
    expect(toCents(45)).toBe(4500);
    expect(toCents("45.50")).toBe(4550);
    expect(toCents(" 12.5 ")).toBe(1250);
  });

  it("rounds float artifacts correctly", () => {
    // 0.1 + 0.2 style drift lives in floats; cents conversion must be stable.
    expect(toCents(0.1 + 0.2)).toBe(30);
    expect(toCents(19.99)).toBe(1999);
  });

  it("rejects negatives, NaN, malformed strings and non-numbers", () => {
    expect(toCents(-1)).toBeNull();
    expect(toCents(Number.NaN)).toBeNull();
    expect(toCents(Number.POSITIVE_INFINITY)).toBeNull();
    expect(toCents("1.2.3")).toBeNull();
    expect(toCents("abc")).toBeNull();
    expect(toCents("")).toBeNull();
    expect(toCents(null)).toBeNull();
    expect(toCents(undefined)).toBeNull();
    expect(toCents({})).toBeNull();
  });
});

describe("toCents with Prisma Decimal", () => {
  it("accepts Decimal-like objects from DB price columns", async () => {
    const { Prisma } = await import("@/generated/prisma/client");
    expect(toCents(new Prisma.Decimal("45.10"))).toBe(4510);
    expect(toCents(new Prisma.Decimal("0.30"))).toBe(30);
    expect(resolveUnitPriceCents(new Prisma.Decimal("45"), [])).toBe(4500);
  });
});

describe("fromCents / formatting", () => {
  it("round-trips cents", () => {
    expect(fromCents(4550)).toBe(45.5);
    expect(toCents(fromCents(4550))).toBe(4550);
  });

  it("formats with grouping and two decimals", () => {
    expect(formatMoney(1000)).toContain("1,000.00");
    expect(formatMoney(45.5)).toContain("45.50");
    expect(formatCents(30)).toContain("0.30");
  });

  it("renders invalid amounts as L. 0.00 (never NaN)", () => {
    expect(formatMoney(Number.NaN)).toContain("0.00");
    expect(formatMoney("xyz")).toContain("0.00");
    expect(formatMoney(undefined)).toContain("0.00");
  });

  it("preserves the sign of negative amounts (cash shortages)", () => {
    expect(formatMoney(-50)).toBe("-L. 50.00");
    expect(formatMoney(-0.01)).toBe("-L. 0.01");
    expect(formatMoney(null)).toContain("0.00");
  });
});

describe("parseTenderInput", () => {
  it("parses well-formed tender strings", () => {
    expect(parseTenderInput("500")).toBe(50000);
    expect(parseTenderInput("500.5")).toBe(50050);
    expect(parseTenderInput("0.30")).toBe(30);
    expect(parseTenderInput(" 200 ")).toBe(20000);
  });

  it("rejects malformed tender strings", () => {
    expect(parseTenderInput("")).toBeNull();
    expect(parseTenderInput("1.2.3")).toBeNull();
    expect(parseTenderInput("abc")).toBeNull();
    expect(parseTenderInput("10,5")).toBeNull();
    expect(parseTenderInput("-50")).toBeNull();
    expect(parseTenderInput("1.234")).toBeNull();
  });
});

describe("resolveUnitPriceCents", () => {
  const options = [
    { title: "Normal", additionalPrice: 45 },
    { title: "Grande", additionalPrice: 60 },
  ];

  it("uses base price without an option title", () => {
    expect(resolveUnitPriceCents(45, options)).toBe(4500);
  });

  it("uses the absolute variant price for a known option", () => {
    expect(resolveUnitPriceCents(45, options, "Grande")).toBe(6000);
  });

  it("returns null for an unknown option title", () => {
    expect(resolveUnitPriceCents(45, options, "Inexistente")).toBeNull();
  });
});
