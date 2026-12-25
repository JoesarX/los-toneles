"use client";

import { toast } from "react-toastify";

/**
 * Success toast with a "Deshacer" action — the one undo pattern used
 * across admin (cancelled order/sale, hidden product). Stays a few
 * seconds so the action can be reversed before anything is final.
 */
export const toastWithUndo = (message: string, onUndo: () => void) => {
  toast(
    ({ closeToast }) => (
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="min-w-0">{message}</span>
        <button
          type="button"
          className="shrink-0 font-bold text-amber underline underline-offset-2"
          onClick={() => {
            onUndo();
            closeToast?.();
          }}
        >
          Deshacer
        </button>
      </div>
    ),
    { autoClose: 7000, closeOnClick: false }
  );
};
