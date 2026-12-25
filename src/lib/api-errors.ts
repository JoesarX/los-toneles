/**
 * Maps API errors to the one plain Spanish phrasing used across admin.
 * Server routes should already send Spanish messages; this is the safety
 * net for any legacy English string (and expired sessions) so a
 * non-technical user never sees "Something went wrong!".
 */
const ENGLISH_MESSAGES: Record<string, string> = {
  "You are not allowed!": "No tienes permiso para hacer esto.",
  "Something went wrong!": "Algo salió mal. Inténtalo de nuevo.",
  "You are not authenticated!":
    "Tu sesión expiró. Vuelve a iniciar sesión.",
  "Missing user email.": "Falta el correo de tu cuenta.",
};

export const spanishErrorMessage = (
  message: string | null | undefined,
  status?: number,
  fallback = "Algo salió mal. Inténtalo de nuevo."
): string => {
  const trimmed = message?.trim();
  if (trimmed) {
    const mapped = ENGLISH_MESSAGES[trimmed];
    if (mapped) return mapped;
    // Already a specific (Spanish) message from the server: keep it,
    // even on 401/403 — it carries more useful detail than a generic one.
    return trimmed;
  }
  if (status === 401) return "Tu sesión expiró. Vuelve a iniciar sesión.";
  if (status === 403) return "No tienes permiso para hacer esto.";
  return fallback;
};
