import { z } from "zod";

/**
 * One order line as sent by clients (cart + POS).
 * `title`/`img`/`price`/`subtotal` are legacy display fields the producers
 * still send: they are accepted for compatibility but IGNORED for pricing —
 * the server re-prices every line from the database (see lib/order-lines.ts)
 * and stores its own computed values. Phase 04 switches producers to
 * ids-only lines; the legacy fields then become removable.
 */
export const orderLineInputSchema = z
  .object({
    id: z.string().trim().min(1).max(100),
    quantity: z.number().int().min(1).max(999),
    optionTitle: z.string().trim().min(1).max(80).optional(),
    title: z.string().max(200).optional(),
    img: z.string().max(2048).optional(),
    price: z.number().finite().min(0).max(1_000_000).optional(),
    subtotal: z.number().finite().min(0).max(1_000_000_000).optional(),
  })
  .strict();

const nullableText = (max: number) =>
  z.string().trim().max(max).nullable().optional();

export const createOrderSchema = z
  .object({
    products: z.array(orderLineInputSchema).min(1).max(100),
    // Legacy client total: accepted, never trusted (recomputed server-side).
    price: z.number().finite().min(0).max(1_000_000_000).optional(),
    status: z.string().trim().max(50).optional(),
    source: z.string().trim().max(50).optional(),
    customerName: nullableText(200),
    scheduledFor: z.string().trim().max(64).nullable().optional(),
    amountPaid: z.number().finite().min(0).max(1_000_000_000).nullable().optional(),
    changeGiven: z.number().finite().min(0).max(1_000_000_000).nullable().optional(),
    paymentMethod: nullableText(50),
    notes: nullableText(1000),
  })
  .strict();

/**
 * PUT /api/orders/[id] body (admin only):
 * - a bare status string (legacy), or
 * - a partial object. `price` is accepted for compatibility with the POS
 *   edit flow but ignored: totals are recomputed from `products`, and a
 *   price-only update changes nothing (→ "Nothing to update" 400).
 */
export const updateOrderSchema = z.union([
  z.string().trim().min(1).max(50),
  z
    .object({
      status: z.string().trim().max(50).optional(),
      products: z.array(orderLineInputSchema).min(1).max(100).optional(),
      price: z.number().finite().min(0).max(1_000_000_000).optional(),
      customerName: nullableText(200),
      notes: nullableText(1000),
      amountPaid: z.number().finite().min(0).max(1_000_000_000).nullable().optional(),
      changeGiven: z.number().finite().min(0).max(1_000_000_000).nullable().optional(),
    })
    .strict()
    .refine((value) => Object.keys(value).length > 0, {
      message: "No hay campos para actualizar.",
    }),
]);

/** GET /api/orders query params (invalid values → 400). */
export const listOrdersQuerySchema = z
  .object({
    source: z.string().trim().min(1).max(50).optional(),
    status: z.string().trim().min(1).max(50).optional(),
    open: z.literal("true").optional(),
    limit: z.coerce.number().int().positive().max(200).optional(),
  })
  .strict();

export type OrderLineInput = z.infer<typeof orderLineInputSchema>;
export type CreateOrderInput = z.infer<typeof createOrderSchema>;
export type UpdateOrderInput = z.infer<typeof updateOrderSchema>;
