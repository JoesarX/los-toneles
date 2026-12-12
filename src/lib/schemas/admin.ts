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
