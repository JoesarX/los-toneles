"use client";

import { formatMoney } from "@/lib/money";
import { ProductType } from "@/types/types";
import { useCartStore } from "@/utils/store";
import { Banknote, Minus, Plus, ShoppingBag } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";

const Price = ({
  product,
  selectedIndex,
  onSelectedIndexChange,
}: {
  product: ProductType;
  selectedIndex?: number;
  onSelectedIndexChange?: (index: number) => void;
}) => {
  const [internalSelected, setInternalSelected] = useState(0);
  const selected = selectedIndex ?? internalSelected;
  const setSelected = (value: number) => {
    setInternalSelected(value);
    onSelectedIndexChange?.(value);
  };
  const [quantity, setQuantity] = useState(1);
  const addToCart = useCartStore((state) => state.addToCart);

  const options = product.options ?? [];
  const hasOptions = options.length > 0;
  // Clamp the selection: `selected` must stay valid if the product prop
  // changes to one with fewer options.
  const safeSelected = Math.min(selected, Math.max(0, options.length - 1));
  const selectedOption = hasOptions ? options[safeSelected] : undefined;
  const unitPrice = selectedOption ? selectedOption.additionalPrice : product.price;
  const total = unitPrice * quantity;
  const optionTitle = selectedOption?.title;

  const handleAdd = () => {
    if (product.isSoldOut) {
      toast.info("Este producto está agotado por hoy.");
      return;
    }
    addToCart({
      id: product.id,
      title: product.title,
      img: selectedOption?.img ?? product.img,
      price: unitPrice,
      subtotal: total,
      ...(optionTitle ? { optionTitle } : {}),
      quantity,
    });
    toast.success(`${product.title} agregado al carrito`);
  };

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-end gap-3">
        <span className="font-display text-4xl font-semibold text-tonel">
          {formatMoney(total)}
        </span>
        {quantity > 1 && (
          <span className="pb-1 text-sm font-medium text-espresso/55">
            {formatMoney(unitPrice)} c/u
          </span>
        )}
      </div>

      {hasOptions && (
        <div className="mt-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-espresso/50">
            Elige una opción
          </p>
          <div className="mt-3 grid gap-2 sm:grid-cols-2">
            {options.map((option, index) => {
              const active = safeSelected === index;
              return (
                <button
                  key={option.title}
                  type="button"
                  onClick={() => setSelected(index)}
                  aria-pressed={active}
                  className={`flex items-center justify-between rounded-2xl border px-4 py-3 text-left text-sm font-semibold transition ${
                    active
                      ? "border-tonel bg-tonel text-cream shadow-soft"
                      : "border-sand bg-white/60 text-tonel hover:border-tonel/40 hover:bg-sand/50"
                  }`}
                >
                  <span>{option.title}</span>
                  <span className={active ? "text-amber" : "text-espresso/55"}>
                    {formatMoney(option.additionalPrice)}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <div className="flex items-center justify-between rounded-2xl border border-sand bg-white/60 px-2 py-2 sm:w-44">
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.max(1, value - 1))}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-tonel transition hover:bg-sand disabled:opacity-40"
            disabled={quantity === 1}
            aria-label="Disminuir cantidad"
          >
            <Minus className="h-4 w-4" />
          </button>
          <span className="min-w-8 text-center text-lg font-bold text-tonel">
            {quantity}
          </span>
          <button
            type="button"
            onClick={() => setQuantity((value) => Math.min(99, value + 1))}
            className="flex h-10 w-10 items-center justify-center rounded-xl text-tonel transition hover:bg-sand"
            aria-label="Aumentar cantidad"
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          disabled={product.isSoldOut}
          className="inline-flex flex-1 items-center justify-center gap-2 rounded-2xl bg-terracotta px-6 py-4 text-sm font-bold text-white shadow-soft transition hover:bg-terracotta-deep disabled:cursor-not-allowed disabled:bg-espresso/30"
        >
          <ShoppingBag className="h-4 w-4" />
          {product.isSoldOut ? "Agotado por hoy" : "Agregar al carrito"}
        </button>
      </div>

      <p className="mt-4 flex items-center gap-2 text-xs font-medium text-espresso/55">
        <Banknote className="h-4 w-4 text-olive" />
        Pago en efectivo al recoger tu pedido en el local.
      </p>
    </div>
  );
};

export default Price;
