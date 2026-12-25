import { describe, expect, it } from "vitest";

import { spanishErrorMessage } from "./api-errors";

describe("spanishErrorMessage", () => {
  it("translates legacy English API messages", () => {
    expect(spanishErrorMessage("You are not allowed!")).toBe(
      "No tienes permiso para hacer esto."
    );
    expect(spanishErrorMessage("Something went wrong!")).toBe(
      "Algo salió mal. Inténtalo de nuevo."
    );
    expect(spanishErrorMessage("You are not authenticated!")).toContain(
      "sesión expiró"
    );
  });

  it("maps status codes when there is no usable message", () => {
    expect(spanishErrorMessage(null, 401)).toContain("sesión expiró");
    expect(spanishErrorMessage(undefined, 403)).toBe(
      "No tienes permiso para hacer esto."
    );
    expect(spanishErrorMessage("", 500)).toBe(
      "Algo salió mal. Inténtalo de nuevo."
    );
  });

  it("passes through Spanish messages untouched", () => {
    expect(spanishErrorMessage("Tu sesión expiró. Vuelve a iniciar sesión.", 403)).toBe(
      "Tu sesión expiró. Vuelve a iniciar sesión."
    );
    expect(spanishErrorMessage("La caja ya está abierta.", 409)).toBe(
      "La caja ya está abierta."
    );
  });

  it("uses the caller's fallback for unknown failures", () => {
    expect(spanishErrorMessage(null, undefined, "No se pudo cargar.")).toBe(
      "No se pudo cargar."
    );
  });
});
