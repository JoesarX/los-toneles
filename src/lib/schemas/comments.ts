import { z } from "zod";

/**
 * POST /api/comments body. `userEmail` is intentionally NOT a field:
 * it is always derived from the session server-side (strict mode rejects
 * any client-sent identity field).
 */
export const createCommentSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    comment: z.string().trim().min(1).max(1000),
    ratingWeb: z.number().int().min(1).max(5),
    ratingFood: z.number().int().min(1).max(5),
  })
  .strict();

export type CreateCommentInput = z.infer<typeof createCommentSchema>;
