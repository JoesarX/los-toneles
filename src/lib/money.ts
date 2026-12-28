/**
 * Money handling — single source of truth.
 *
 * Prices in this business are TAX-INCLUSIVE (no ISV line item):
 * the amount charged is the amount summed from line prices.
 * If itemized tax is ever required, it belongs here, in one place.
 *
 * Internally money is integer cents. Lempiras (numbers) exist only at
 * boundaries: DB `Decimal` columns and legacy JSON display fields.
 */

const MAX_CENTS = 100_000_000_000; // L. 1,000,000,000 — sanity ceiling

/**
 * Convert a lempira amount (number, numeric string, or Prisma Decimal)
 * to integer cents. Returns null for anything non-finite, negative, or
 * unparsable (e.g. "1.2.3"). Rounds to the nearest cent.
 */
export const toCents = (value: unknown): number | null => {
  let amount: number;

  if (
    typeof value === "object" &&
    value !== null &&
    "toNumber" in value &&
    typeof (value as { toNumber: unknown }).toNumber === "function"
  ) {
    // Prisma Decimal (DB price columns are Decimal objects, not numbers).
    amount = (value as { toNumber: () => number }).toNumber();
  } else if (typeof value === "number") {
    amount = value;
  } else if (typeof value === "string") {
    const trimmed = value.trim();
    if (!/^\d+(\.\d+)?$/.test(trimmed)) return null;
    amount = Number(trimmed);
  } else {
    return null;
  }

  if (!Number.isFinite(amount) || amount < 0) return null;
  const cents = Math.round(amount * 100);
  if (!Number.isSafeInteger(cents) || cents > MAX_CENTS) return null;
  return cents;
};

/** Integer cents → lempira number for Prisma Decimal fields / legacy JSON. */
export const fromCents = (cents: number): number => cents / 100;

const grouped = new Intl.NumberFormat("es-HN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

const rawNumber = (value: unknown): number => {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value.trim());
  if (
    typeof value === "object" &&
    value !== null &&
    "toNumber" in value &&
    typeof (value as { toNumber: unknown }).toNumber === "function"
  ) {
    return (value as { toNumber: () => number }).toNumber();
  }
  return Number.NaN;
};

/**
 * Canonical display for a lempira amount. Invalid/NaN renders as L. 0.00.
 * Negative amounts (e.g. a cash-count shortage) keep their sign: -L. 50.00.
 */
export const formatMoney = (value: unknown): string => {
  const raw = rawNumber(value);
  if (!Number.isFinite(raw)) return `L. ${grouped.format(0)}`;
  const cents = toCents(Math.abs(raw)) ?? 0;
  return `${raw < 0 ? "-" : ""}L. ${grouped.format(cents / 100)}`;
};

/** Canonical display for integer cents. */
export const formatCents = (cents: number): string =>
  `L. ${grouped.format(cents / 100)}`;

/**
 * Parse a tender/cash text input ("500", "500.50") into cents.
 * Returns null for empty or malformed input ("1.2.3", "abc", "10,5").
 * Comma decimals are intentionally not accepted: inputs use inputMode
 * decimal with a dot separator.
 */
export const parseTenderInput = (raw: string): number | null => {
  const trimmed = raw.trim();
  if (!trimmed || !/^\d+(\.\d{1,2})?$/.test(trimmed)) return null;
  return toCents(trimmed);
};

export type PriceableOption = {
  title: string;
  additionalPrice: number;
  img?: string;
};

/**
 * Unit price (cents) for a product line, resolved from stored product data.
 * `additionalPrice` is the ABSOLUTE variant price (not base + additional),
 * matching what the POS and product page have always charged.
 * Falls back to the base price when no option title is given.
 * Returns null when a named option does not exist on the product.
 */
export const resolveUnitPriceCents = (
  basePrice: unknown,
  options: PriceableOption[],
  optionTitle?: string
): number | null => {
  if (optionTitle) {
    const option = options.find((entry) => entry.title === optionTitle);
    if (!option) return null;
    return toCents(option.additionalPrice);
  }
  return toCents(basePrice);
};
