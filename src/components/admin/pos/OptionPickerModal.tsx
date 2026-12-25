import type { ProductType } from "@/types/types";
import { X } from "lucide-react";

import { useModalA11y } from "@/components/admin/pos/useModalA11y";
import { formatMoney } from "@/lib/money";

type OptionPickerModalProps = {
  product: ProductType;
  onClose: () => void;
  onSelect: (option: { title: string; additionalPrice: number }) => void;
};

export const OptionPickerModal = ({
  product,
  onClose,
  onSelect,
}: OptionPickerModalProps) => {
  useModalA11y(onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/50 p-4 backdrop-blur-sm sm:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="option-picker-title"
        className="max-h-[92dvh] w-full max-w-md overflow-y-auto overscroll-contain rounded-3xl border border-sand bg-cream p-5 shadow-lift"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-terracotta-deep">
              Elegir opción
            </p>
            <h2
              id="option-picker-title"
              className="mt-1 font-display text-2xl font-semibold text-tonel"
            >
              {product.title}
            </h2>
            <p className="mt-1 text-xs text-espresso/80">
              El precio que ves es el precio final si eliges esa opción.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-9 min-w-9 shrink-0 items-center justify-center rounded-full p-2 text-espresso/65 transition hover:bg-sand hover:text-tonel"
            aria-label="Cerrar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 space-y-2">
          {product.options?.map((option) => (
            <button
              key={option.title}
              type="button"
              onClick={() => onSelect(option)}
              className="flex w-full items-center justify-between rounded-2xl border border-sand bg-white px-4 py-3 text-left text-sm font-semibold text-tonel transition hover:border-terracotta/40 hover:bg-sand/40"
            >
              <span>{option.title}</span>
              <span className="text-terracotta-deep">
                {formatMoney(option.additionalPrice)}
              </span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
