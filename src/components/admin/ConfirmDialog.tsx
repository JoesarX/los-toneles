"use client";

import { useId } from "react";

import { useModalA11y } from "@/components/admin/pos/useModalA11y";

/**
 * The one confirmation dialog used across admin for destructive actions
 * (delete product, cancel sale/order, block user, mark sold out).
 * Render it conditionally: `{target && <ConfirmDialog ... />}`.
 * Escape cancels; backdrop click cancels.
 */
const ConfirmDialog = ({
  title,
  message,
  confirmLabel = "Sí, continuar",
  variant = "danger",
  onConfirm,
  onCancel,
}: {
  title: string;
  message: string;
  confirmLabel?: string;
  variant?: "danger" | "primary";
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  useModalA11y(onCancel);
  const titleId = useId();

  return (
    <div
      className="fixed inset-0 z-[60] flex items-end justify-center bg-espresso/50 p-3 backdrop-blur-sm sm:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) onCancel();
      }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="w-full max-w-md rounded-3xl border border-sand bg-cream p-5 shadow-lift"
      >
        <h2
          id={titleId}
          className="font-display text-2xl font-semibold text-tonel"
        >
          {title}
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-espresso/85">
          {message}
        </p>
        <div className="mt-5 flex gap-2">
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex min-h-11 flex-1 items-center justify-center rounded-full border border-tonel/20 bg-white px-5 py-2.5 text-sm font-bold text-tonel transition hover:bg-sand"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className={`inline-flex min-h-11 flex-1 items-center justify-center rounded-full px-5 py-2.5 text-sm font-bold text-white shadow-sm transition ${
              variant === "danger"
                ? "bg-terracotta-deep hover:bg-[#933f24]"
                : "bg-tonel hover:bg-tonel-deep"
            }`}
          >
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmDialog;
