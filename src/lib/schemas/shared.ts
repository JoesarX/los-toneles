import { NextResponse } from "next/server";
import type { ZodError } from "zod";

/** Uniform 400 for schema failures: generic message + field issues, no internals. */
export const validationResponse = (error: ZodError) =>
  NextResponse.json(
    {
      message: "Datos inválidos.",
      issues: error.issues.map((issue) => ({
        path: issue.path.join("."),
        message: issue.message,
      })),
    },
    { status: 400 }
  );
