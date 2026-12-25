import type { CartItemType, OrderType } from "@/types/types";
import {
  Banknote,
  CheckCircle2,
  Loader2,
  Minus,
  Plus,
  RotateCcw,
  ShoppingBag,
  Trash2,
} from "lucide-react";
import Image from "next/image";

import { TenderPanel } from "@/components/admin/pos/TenderPanel";
import { formatMoney, fromCents } from "@/lib/money";
import { orderRef } from "@/lib/orders";
import { itemKey } from "@/utils/store";

type CartPanelProps = {
  editingOrder: OrderType | null;
  onDiscardEdit: () => void;
  cart: CartItemType[];
  cartItemCount: number;
  lastOrder: OrderType | null;
  onNewSale: () => void;
  onClearCart: () => void;
  onChangeQuantity: (item: CartItemType, delta: number) => void;
  onRemoveItem: (item: CartItemType) => void;
  totalCents: number;
  tenderCents: number | null;
  changeCents: number;
  cashValid: boolean;
  cashGiven: string;
  billCounts: Record<number, number>;
  onCashInput: (raw: string) => void;
  onAddBill: (bill: number) => void;
  onRemoveBill: (bill: number) => void;
  onClearCash: () => void;
  onSetExactCash: () => void;
  customerName: string;
  onCustomerNameChange: (value: string) => void;
  notes: string;
  onNotesChange: (value: string) => void;
  isSubmitting: boolean;
  onSubmit: () => void;
};

export const CartPanel = ({
  editingOrder,
  onDiscardEdit,
  cart,
  cartItemCount,
  lastOrder,
  onNewSale,
  onClearCart,
  onChangeQuantity,
  onRemoveItem,
  totalCents,
  tenderCents,
  changeCents,
  cashValid,
  cashGiven,
  billCounts,
  onCashInput,
  onAddBill,
  onRemoveBill,
  onClearCash,
  onSetExactCash,
  customerName,
  onCustomerNameChange,
  notes,
  onNotesChange,
  isSubmitting,
  onSubmit,
}: CartPanelProps) => (
  <aside className="flex h-full min-h-0 flex-col rounded-2xl border border-sand bg-white/80 p-3 shadow-sm">
    {editingOrder && (
      <div className="mb-2 flex shrink-0 items-center justify-between gap-2 rounded-xl border border-amber/35 bg-amber/10 px-2.5 py-2">
        <p className="min-w-0 truncate text-[10px] font-bold text-espresso/70">
          Editando venta #{orderRef(editingOrder.id)}
        </p>
        <button
          type="button"
          onClick={onDiscardEdit}
          className="inline-flex min-h-9 shrink-0 items-center rounded-full bg-tonel px-3 py-2 text-[11px] font-bold text-cream"
        >
          Descartar
        </button>
      </div>
    )}
    <div className="flex shrink-0 items-start justify-between gap-2">
      <div>
        <h2 className="font-display text-xl font-semibold leading-tight text-tonel">
          {editingOrder ? "Editar venta" : "Venta actual"}
        </h2>
        <p className="text-[10px] font-semibold uppercase tracking-[0.14em] text-espresso/65">
          {cartItemCount} {cartItemCount === 1 ? "artículo" : "artículos"}
        </p>
      </div>
      {cart.length > 0 && (
        <button
          type="button"
          onClick={onClearCart}
          className="inline-flex min-h-9 shrink-0 items-center rounded-full border-2 border-terracotta-deep bg-terracotta/5 px-3 py-2 text-[11px] font-bold text-terracotta-deep transition hover:bg-terracotta/15"
        >
          Vaciar venta
        </button>
      )}
    </div>

    <div className="mt-2 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-1">
      {cart.length === 0 ? (
        lastOrder ? (
          <div className="rounded-xl border border-olive/25 bg-olive/10 p-3">
            <div className="flex items-center gap-2">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-olive text-white">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-bold text-tonel">
                  Cobrado {formatMoney(lastOrder.price)}
                </p>
                <p className="truncate text-[10px] text-espresso/60">
                  Cambio:{" "}
                  <span className="font-bold text-olive">
                    {formatMoney(lastOrder.changeGiven ?? 0)}
                  </span>
                  {lastOrder.customerName
                    ? ` · ${lastOrder.customerName}`
                    : ""}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onNewSale}
              className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-tonel px-3 py-2 text-[11px] font-bold text-cream transition hover:bg-tonel-deep"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Nueva venta
            </button>
          </div>
        ) : (
          <div className="rounded-xl border border-dashed border-sand-deep px-4 py-6 text-center">
            <ShoppingBag className="mx-auto h-5 w-5 text-espresso/25" />
            <p className="mt-2 text-[11px] text-espresso/65">
              Agrega productos para comenzar.
            </p>
          </div>
        )
      ) : (
        cart.map((item) => (
          <div key={itemKey(item)} className="flex items-start gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-sand/60">
              {item.img ? (
                <Image
                  src={item.img}
                  alt={item.title}
                  width={40}
                  height={40}
                  className="h-8 w-8 object-contain"
                />
              ) : (
                <ShoppingBag className="h-4 w-4 text-tonel/30" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-bold text-tonel">
                {item.title}
              </p>
              {item.optionTitle && (
                <p className="truncate text-[10px] text-espresso/65">
                  {item.optionTitle}
                </p>
              )}
              <p className="text-[11px] font-semibold text-espresso/65">
                {formatMoney(item.subtotal)}
              </p>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => onChangeQuantity(item, -1)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sand/70 text-tonel transition hover:bg-sand"
                aria-label={`Quitar uno de ${item.title}`}
              >
                <Minus className="h-3 w-3" />
              </button>
              <span className="min-w-5 text-center text-xs font-bold text-tonel">
                {item.quantity}
              </span>
              <button
                type="button"
                onClick={() => onChangeQuantity(item, 1)}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sand/70 text-tonel transition hover:bg-sand"
                aria-label={`Agregar uno de ${item.title}`}
              >
                <Plus className="h-3 w-3" />
              </button>
              <button
                type="button"
                onClick={() => onRemoveItem(item)}
                className="ml-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-sand/70 text-espresso/75 transition hover:bg-terracotta/15 hover:text-terracotta-deep"
                aria-label={`Eliminar ${item.title}`}
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          </div>
        ))
      )}
    </div>

    <div className="mt-2 shrink-0 border-t border-sand pt-2">
      <div className="flex items-end justify-between gap-3">
        <div>
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-espresso/65">
            Total
          </p>
          <p className="font-display text-4xl font-semibold leading-none text-tonel">
            {formatMoney(fromCents(totalCents))}
          </p>
        </div>
        <div className="pb-0.5 text-right">
          <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-espresso/65">
            Cambio
          </p>
          <p
            className={`font-display text-xl font-semibold leading-tight ${
              cashValid ? "text-olive" : "text-espresso/65"
            }`}
          >
            {cashValid ? formatMoney(fromCents(changeCents)) : "—"}
          </p>
        </div>
      </div>
      {cashGiven.trim() !== "" && !cashValid && totalCents > 0 && (
        <p className="text-[10px] font-semibold text-terracotta-deep">
          Falta {formatMoney(fromCents(totalCents - (tenderCents ?? 0)))}{" "}
          para cubrir el total.
        </p>
      )}
    </div>

    <div className="mt-2 grid shrink-0 grid-cols-2 gap-1.5">
      <input
        type="text"
        value={customerName}
        onChange={(event) => onCustomerNameChange(event.target.value)}
        placeholder="Cliente"
        aria-label="Nombre del cliente"
        className="min-w-0 rounded-lg border border-sand bg-cream/60 px-2.5 py-2 text-xs text-espresso outline-none transition placeholder:text-espresso/65 focus:border-terracotta"
      />
      <input
        type="text"
        value={notes}
        onChange={(event) => onNotesChange(event.target.value)}
        placeholder="Nota"
        aria-label="Nota de la venta"
        className="min-w-0 rounded-lg border border-sand bg-cream/60 px-2.5 py-2 text-xs text-espresso outline-none transition placeholder:text-espresso/65 focus:border-terracotta"
      />
    </div>

    <TenderPanel
      cashGiven={cashGiven}
      onCashInput={onCashInput}
      billCounts={billCounts}
      onAddBill={onAddBill}
      onRemoveBill={onRemoveBill}
      onClearCash={onClearCash}
      onSetExactCash={onSetExactCash}
      totalCents={totalCents}
    />

    <button
      type="button"
      onClick={onSubmit}
      disabled={cart.length === 0 || !cashValid || isSubmitting}
      className="mt-2 inline-flex w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-terracotta-deep px-4 py-3 text-sm font-bold text-white shadow-soft transition hover:bg-terracotta-deep disabled:cursor-not-allowed disabled:opacity-50"
    >
      {isSubmitting ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" />
          {editingOrder ? "Guardando..." : "Registrando..."}
        </>
      ) : (
        <>
          <Banknote className="h-4 w-4" />
          {editingOrder ? "Guardar cambios" : "Cobrar y registrar"}
        </>
      )}
    </button>
  </aside>
);
