import type { OrderType } from "@/types/types";
import {
  Ban,
  History,
  Loader2,
  Pencil,
  RotateCcw,
  X,
} from "lucide-react";

import { useModalA11y } from "@/components/admin/pos/useModalA11y";
import { formatMoney } from "@/lib/money";
import {
  isOrderStatus,
  orderDateTime,
  orderRef,
  orderStatusMeta,
} from "@/lib/orders";

type OrderHistoryModalProps = {
  orders: OrderType[];
  isLoading: boolean;
  pendingId: string | null;
  onClose: () => void;
  onEdit: (order: OrderType) => void;
  onCancel: (order: OrderType) => void;
  onReactivate: (order: OrderType) => void;
};

export const OrderHistoryModal = ({
  orders,
  isLoading,
  pendingId,
  onClose,
  onEdit,
  onCancel,
  onReactivate,
}: OrderHistoryModalProps) => {
  useModalA11y(onClose);

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-espresso/50 p-3 backdrop-blur-sm sm:items-center"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="order-history-title"
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col rounded-3xl border border-sand bg-cream p-4 shadow-lift sm:p-5"
      >
        <div className="flex shrink-0 items-start justify-between gap-4">
          <div>
            <p className="inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[0.2em] text-terracotta-deep">
              <History className="h-3.5 w-3.5" />
              Ventas recientes
            </p>
            <h2
              id="order-history-title"
              className="mt-1 font-display text-2xl font-semibold text-tonel"
            >
              Historial de caja
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-9 min-w-9 items-center justify-center rounded-full p-2 text-espresso/65 transition hover:bg-sand hover:text-tonel"
            aria-label="Cerrar historial"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-4 min-h-0 flex-1 space-y-2 overflow-y-auto overscroll-contain pr-1">
          {isLoading ? (
            Array.from({ length: 4 }).map((_, index) => (
              <div
                key={index}
                className="h-24 animate-pulse rounded-2xl border border-sand bg-white/60"
              />
            ))
          ) : orders.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-sand-deep px-4 py-10 text-center text-xs text-espresso/65">
              Todavía no hay ventas registradas en caja.
            </p>
          ) : (
            orders.map((order) => {
              const items = order.products ?? [];
              const itemCount = items.reduce(
                (sum, item) => sum + Number(item.quantity || 0),
                0
              );
              const isCancelled = order.status === "cancelled";
              const isPaid = order.status === "paid";
              const pending = pendingId === order.id;

              return (
                <article
                  key={order.id}
                  className="rounded-2xl border border-sand bg-white/80 p-3"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-tonel">
                        #{orderRef(order.id)} ·{" "}
                        {order.customerName || "Cliente en local"}
                      </p>
                      <p className="mt-0.5 text-[10px] text-espresso/65">
                        {orderDateTime(order.createdAt)} · {itemCount}{" "}
                        {itemCount === 1 ? "artículo" : "artículos"}
                      </p>
                    </div>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide ${
                        isCancelled
                          ? "bg-terracotta/10 text-terracotta-deep"
                          : isPaid
                            ? "bg-olive/10 text-olive"
                            : "bg-amber/15 text-espresso/60"
                      }`}
                    >
                      {isOrderStatus(order.status)
                        ? orderStatusMeta[order.status].label
                        : order.status}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-sand/70 pt-2">
                    <p className="min-w-0 flex-1 truncate text-[10px] text-espresso/65">
                      {items.length > 0
                        ? items
                            .slice(0, 3)
                            .map((item) => `${item.quantity}× ${item.title}`)
                            .join(" · ")
                        : "Sin artículos"}
                      {items.length > 3 ? ` · +${items.length - 3} más` : ""}
                    </p>
                    <p className="font-display text-lg font-semibold text-tonel">
                      {formatMoney(order.price)}
                    </p>
                  </div>

                  <div className="mt-2 flex items-center justify-end gap-1.5">
                    {isPaid && (
                      <>
                        <button
                          type="button"
                          onClick={() => onEdit(order)}
                          className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-tonel/15 bg-white px-3.5 py-2 text-xs font-bold text-tonel transition hover:bg-sand"
                        >
                          <Pencil className="h-3 w-3" />
                          Editar
                        </button>
                        <button
                          type="button"
                          onClick={() => onCancel(order)}
                          disabled={pending}
                          className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full border-2 border-terracotta-deep bg-terracotta/5 px-3.5 py-2 text-xs font-bold text-terracotta-deep transition hover:bg-terracotta/15 disabled:opacity-50"
                        >
                          {pending ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Ban className="h-3 w-3" />
                          )}
                          Cancelar
                        </button>
                      </>
                    )}
                    {isCancelled && (
                      <button
                        type="button"
                        onClick={() => onReactivate(order)}
                        disabled={pending}
                        className="inline-flex min-h-9 items-center gap-1.5 whitespace-nowrap rounded-full border border-tonel/15 bg-white px-3.5 py-2 text-xs font-bold text-tonel transition hover:bg-sand disabled:opacity-50"
                      >
                        {pending ? (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        ) : (
                          <RotateCcw className="h-3 w-3" />
                        )}
                        Reactivar
                      </button>
                    )}
                  </div>
                </article>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
};
