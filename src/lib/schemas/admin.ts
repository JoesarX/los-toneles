import { STATS_RANGES } from "@/types/stats";
import { z } from "zod";

const moneyField = z.number().finite().min(0).max(1_000_000_000);
const notesField = z.string().trim().max(500).optional();

/** POST /api/admin/cash-session — discriminated by `action`. */
export const cashSessionActionSchema = z.union([
  z
    .object({
      action: z.literal("open"),
      startingCash: moneyField,
      notes: notesField,
    })
    .strict(),
  z
    .object({
      action: z.literal("close"),
      endingCash: moneyField,
      notes: notesField,
    })
    .strict(),
]);

export type CashSessionActionInput = z.infer<typeof cashSessionActionSchema>;

const isoDateOnly = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Se esperaba una fecha YYYY-MM-DD.");

/** GET /api/admin/stats query params. Semantic checks (real calendar dates,
 * span cap) live in the route's resolveRange. */
export const statsQuerySchema = z
  .object({
    range: z.enum(STATS_RANGES).optional(),
    from: isoDateOnly.optional(),
    to: isoDateOnly.optional(),
  })
  .strict();

export type StatsQueryInput = z.infer<typeof statsQuerySchema>;

/** GET /api/admin/export query params (ISO datetimes from the stats range). */
export const exportQuerySchema = z
  .object({
    from: z.string().trim().max(64).optional(),
    to: z.string().trim().max(64).optional(),
  })
  .strict()
  .refine(
    (value) => {
      if (!value.from || !value.to) return true;
      const from = new Date(value.from).getTime();
      const to = new Date(value.to).getTime();
      return (
        Number.isFinite(from) && Number.isFinite(to) && from <= to
      );
    },
    { message: "Rango de fechas inválido." }
  );

export type ExportQueryInput = z.infer<typeof exportQuerySchema>;
