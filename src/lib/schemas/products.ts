import { z } from "zod";

export const productOptionSchema = z
  .object({
    title: z.string().trim().min(1).max(80),
    // Absolute variant price (not base + additional). Server-side pricing
    // (Phase 03) resolves unit prices from the stored product, never the client.
    additionalPrice: z.number().finite().min(0).max(1_000_000),
    // Optional per-option photo (e.g. the 500 ml bottle). Absent = product img.
    img: z.string().trim().max(2048).optional(),
  })
  .strict();

const productFields = {
  title: z.string().trim().min(1).max(200),
  desc: z.string().trim().min(1).max(2000),
  // 0 is legitimate: options-only products carry base price 0 (see ProductForm).
  price: z.number().finite().min(0).max(1_000_000),
  catSlug: z.string().trim().min(1).max(100),
  img: z.string().trim().max(2048).nullable(),
  isFeatured: z.boolean(),
  isVisible: z.boolean(),
  isSoldOut: z.boolean(),
  options: z.array(productOptionSchema).max(20),
};

/** POST /api/products/admin body (admin ProductForm in add mode). */
export const createProductSchema = z.object(productFields).strict();

/** PUT /api/products/[id] body: full form (edit mode) or single-flag toggles. */
export const updateProductSchema = z
  .object(productFields)
  .partial()
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "No hay campos para actualizar.",
  });

export type CreateProductInput = z.infer<typeof createProductSchema>;
export type UpdateProductInput = z.infer<typeof updateProductSchema>;
