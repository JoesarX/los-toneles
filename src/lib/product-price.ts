import type { ProductType } from "@/types/types";

/**
 * Display-only unit pricing. Kept in a Prisma-free module so client
 * components (POS catalog) can import it without pulling server code
 * into the browser bundle. The server always re-prices from the DB.
 */
export function getProductUnitPrice(product: ProductType): number {
  const value =
    product.options && product.options.length > 0
      ? Math.min(
          ...product.options.map((option) => Number(option.additionalPrice))
        )
      : Number(product.price);

  return Number.isFinite(value) ? value : 0;
}
