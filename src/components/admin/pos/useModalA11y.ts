import { useEffect, useRef } from "react";

/**
 * Minimal dialog accessibility for POS modals (paired with
 * `role="dialog" aria-modal="true" aria-labelledby` on the panel):
 * Escape closes, and focus returns to the element that had focus when
 * the modal opened. Backdrop clicks intentionally do not close.
 */
export const useModalA11y = (onClose: () => void) => {
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const previouslyFocused = document.activeElement;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      if (previouslyFocused instanceof HTMLElement) {
        previouslyFocused.focus();
      }
    };
  }, []);
};
