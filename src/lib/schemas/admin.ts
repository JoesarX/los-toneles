import {
  PERMISSION_KEYS,
  ROLE_VALUES,
  type PermissionKey,
} from "@/lib/permissions";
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

/** GET /api/admin/users — search/filter/pagination (all server-side). */
export const usersQuerySchema = z
  .object({
    q: z.string().trim().max(100).optional(),
    filter: z
      .enum(["all", "panel", "customers", "blocked"])
      .default("all"),
    page: z.coerce.number().int().min(1).default(1),
    pageSize: z.coerce
      .number()
      .int()
      .refine((value) => [10, 25, 50, 100].includes(value), {
        message: "Tamaño de página inválido.",
      })
      .default(25),
  })
  .strict();

export type UsersQueryInput = z.infer<typeof usersQuerySchema>;

/** PATCH /api/admin/users/[id] — role/permissions and/or block toggle. */
export const updateUserSchema = z
  .object({
    role: z.enum(ROLE_VALUES).optional(),
    permissions: z
      .array(z.enum(PERMISSION_KEYS))
      .max(PERMISSION_KEYS.length)
      .optional(),
    isBlocked: z.boolean().optional(),
  })
  .strict()
  .refine(
    (value) =>
      value.role !== undefined ||
      value.permissions !== undefined ||
      value.isBlocked !== undefined,
    { message: "No hay nada que cambiar." }
  );

export type UpdateUserInput = z.infer<typeof updateUserSchema>;

export type { PermissionKey };
