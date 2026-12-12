import { prisma } from "@/utils/connect";
import { fromCents, resolveUnitPriceCents, type PriceableOption } from "./money";
import type { OrderLineInput } from "./schemas/orders";

/**
 * Server-side order pricing. The client sends ids/quantities/option titles;
 * prices, titles and totals ALWAYS come from the database here.
 */

export type StoredOrderLine = {
  id: string;
  title: string;
  img?: string;
  price: number;
  subtotal: number;
  quantity: number;
  optionTitle?: string;
};

export type DbProductForPricing = {
  id: string;
  title: string;
  img: string | null;
  price: unknown;
  isVisible: boolean;
  isSoldOut: boolean;
  options: unknown;
};

export type PricingMode = "online" | "register";

export type PriceLinesResult =
  | { ok: true; lines: StoredOrderLine[]; totalCents: number }
  | { ok: false; message: string };

const normalizeOptions = (value: unknown): PriceableOption[] => {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const option = entry as { title?: unknown; additionalPrice?: unknown };
    const title = typeof option.title === "string" ? option.title : "";
    const additionalPrice =
      typeof option.additionalPrice === "number"
        ? option.additionalPrice
        : Number(option.additionalPrice);
    return title && Number.isFinite(additionalPrice)
      ? [{ title, additionalPrice }]
      : [];
  });
};

/** Pure pricing over already-fetched product rows (unit-testable). */
export const priceLinesFromProducts = (
  products: DbProductForPricing[],
  lines: OrderLineInput[],
  mode: PricingMode
): PriceLinesResult => {
  const byId = new Map(products.map((product) => [product.id, product]));
  let totalCents = 0;
  const stored: StoredOrderLine[] = [];

  for (const line of lines) {
    const product = byId.get(line.id);
    if (!product) {
      return {
        ok: false,
        message: `Un artículo del pedido ya no está disponible.`,
      };
    }
    if (mode === "online" && !product.isVisible) {
      return {
        ok: false,
        message: `“${product.title}” ya no está disponible.`,
      };
    }
    if (mode === "online" && product.isSoldOut) {
      return {
        ok: false,
        message: `“${product.title}” está agotado por hoy.`,
      };
    }

    const unitCents = resolveUnitPriceCents(
      product.price,
      normalizeOptions(product.options),
      line.optionTitle
    );
    if (unitCents === null) {
      return {
        ok: false,
        message: `La opción elegida de “${product.title}” ya no existe.`,
      };
    }

    const lineCents = unitCents * line.quantity;
    totalCents += lineCents;
    stored.push({
      id: product.id,
      title: product.title,
      ...(product.img ? { img: product.img } : {}),
      price: fromCents(unitCents),
      subtotal: fromCents(lineCents),
      quantity: line.quantity,
      ...(line.optionTitle ? { optionTitle: line.optionTitle } : {}),
    });
  }

  return { ok: true, lines: stored, totalCents };
};

/** Fetch products and price the lines. One query for the whole order. */
export const resolveOrderLines = async (
  lines: OrderLineInput[],
  mode: PricingMode
): Promise<PriceLinesResult> => {
  const ids = [...new Set(lines.map((line) => line.id))];
  const products = (await prisma.product.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      title: true,
      img: true,
      price: true,
      isVisible: true,
      isSoldOut: true,
      options: true,
    },
  })) as DbProductForPricing[];

  return priceLinesFromProducts(products, lines, mode);
};
