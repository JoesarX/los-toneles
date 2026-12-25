"use client";

import type { OrderType } from "@/types/types";
import {
  ArrowUpRight,
  Banknote,
  Check,
  ChevronDown,
  Globe,
  Loader2,
  X,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";

import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { formatMoney } from "@/lib/money";
import {
  orderRef,
  orderStatusMeta,
  orderTime,
  scheduledLabel,
  type OrderStatus,
} from "@/lib/orders";

type OnlineOrdersStripProps = {
  openOnlineOrders: OrderType[];
  pendingOnlineOrders: OrderType[];
  readyOnlineOrders: OrderType[];
  isLoaded: boolean;
  hasError: boolean;
  onRetry: () => void;
  onStatusChange: (
    order: OrderType,
    next: OrderStatus,
    options?: { isUndo?: boolean }
  ) => void;
  pendingOrderId: string | null;
};

const nextAction = (
  status: string
): { next: OrderStatus; label: string } | null => {
  if (status === "pending")
    return { next: "ready", label: "Marcar como listo" };
  if (status === "ready") return { next: "paid", label: "Cobrar pedido" };
  return null;
};

export const OnlineOrdersStrip = ({
  openOnlineOrders,
  pendingOnlineOrders,
  readyOnlineOrders,
  isLoaded,
  hasError,
  onRetry,
  onStatusChange,
  pendingOrderId,
}: OnlineOrdersStripProps) => {
  const [expanded, setExpanded] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<OrderType | null>(null);
  const canExpand = isLoaded && !hasError && openOnlineOrders.length > 0;

  return (
    <section className="mt-3 shrink-0 rounded-2xl border border-sand bg-white/75 shadow-sm">
      <div className="flex flex-wrap items-center gap-2 p-2.5 sm:flex-nowrap sm:gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <span
            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
              pendingOnlineOrders.length > 0
                ? "bg-terracotta/10 text-terracotta-deep"
                : "bg-olive/10 text-olive"
            }`}
          >
            <Globe className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-espresso/65">
              Pedidos en línea
            </p>
            <p className="truncate text-xs font-bold text-tonel">
              {pendingOnlineOrders.length} por preparar ·{" "}
              {readyOnlineOrders.length} listos
            </p>
          </div>
        </div>

        <div className="order-3 w-full min-w-0 flex-1 sm:order-none sm:w-auto">
          {hasError ? (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-terracotta/20 bg-terracotta/5 px-2.5 py-1.5">
              <p className="truncate text-[10px] font-semibold text-terracotta-deep">
                No pudimos consultar los pedidos en línea.
              </p>
              <button
                type="button"
                onClick={onRetry}
                className="shrink-0 rounded-full bg-tonel px-2.5 py-1 text-[9px] font-bold text-cream"
              >
                Reintentar
              </button>
            </div>
          ) : !isLoaded ? (
            <div className="flex gap-2 overflow-hidden">
              {Array.from({ length: 3 }).map((_, index) => (
                <div
                  key={index}
                  className="h-12 w-40 shrink-0 animate-pulse rounded-lg bg-sand/60"
                />
              ))}
            </div>
          ) : openOnlineOrders.length === 0 ? (
            <p className="truncate rounded-lg border border-dashed border-sand-deep px-2.5 py-2 text-[10px] text-espresso/65">
              Sin pedidos abiertos. Los nuevos aparecerán aquí y como
              notificación.
            </p>
          ) : (
            <div className="no-scrollbar flex gap-2 overflow-x-auto overscroll-contain">
              {openOnlineOrders.map((order) => {
                const itemCount = (order.products ?? []).reduce(
                  (sum, item) => sum + Number(item.quantity || 0),
                  0
                );
                const isReady = order.status === "ready";

                return (
                  <div
                    key={order.id}
                    className={`w-44 shrink-0 rounded-lg border px-2.5 py-2 ${
                      isReady
                        ? "border-amber/35 bg-amber/5"
                        : "border-sand bg-cream/60"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1.5">
                      <p className="truncate text-xs font-bold text-tonel">
                        {order.customerName ||
                          order.userEmail ||
                          "Cliente en línea"}
                      </p>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                          isReady
                            ? "bg-amber/20 text-espresso"
                            : "bg-terracotta/10 text-terracotta-deep"
                        }`}
                      >
                        {isReady ? "Listo" : "Pendiente"}
                      </span>
                    </div>
                    <p className="truncate text-[11px] text-espresso/75">
                      {itemCount}{" "}
                      {itemCount === 1 ? "artículo" : "artículos"} ·{" "}
                      {formatMoney(order.price)} · {orderTime(order.createdAt)}
                    </p>
                    {order.scheduledFor && (
                      <p className="truncate text-[11px] font-semibold text-terracotta-deep">
                        Programado: {scheduledLabel(order.scheduledFor)}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="ml-auto flex shrink-0 items-center gap-1 sm:ml-0">
          {canExpand && (
            <button
              type="button"
              onClick={() => setExpanded((value) => !value)}
              aria-expanded={expanded}
              className="inline-flex min-h-9 items-center gap-1 rounded-full bg-tonel px-3 py-1.5 text-[11px] font-bold text-cream transition hover:bg-tonel-deep"
            >
              {expanded ? "Contraer pedidos" : "Expandir pedidos"}
              <ChevronDown
                className={`h-3.5 w-3.5 transition-transform ${expanded ? "rotate-180" : ""}`}
              />
            </button>
          )}
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1 rounded-full border border-tonel/15 bg-white px-2.5 py-1.5 text-[11px] font-bold text-tonel transition hover:bg-sand"
          >
            Sala de órdenes
            <ArrowUpRight className="h-3 w-3" />
          </Link>
        </div>
      </div>

      {expanded && canExpand && (
        <div className="max-h-[48vh] overflow-y-auto overscroll-contain border-t border-sand p-2.5">
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {openOnlineOrders.map((order) => {
              const meta = orderStatusMeta[order.status as OrderStatus];
              const action = nextAction(order.status);
              const pending = pendingOrderId === order.id;
              const items = order.products ?? [];

              return (
                <article
                  key={order.id}
                  className="rounded-xl border border-sand bg-cream/60 p-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-tonel">
                        {order.customerName ||
                          order.userEmail ||
                          "Cliente en línea"}
                      </p>
                      <p className="text-[11px] text-espresso/75">
                        #{orderRef(order.id)} · {orderTime(order.createdAt)}
                      </p>
                    </div>
                    <span className="shrink-0 rounded-full bg-tonel px-2 py-1 text-[10px] font-bold text-cream">
                      {meta?.label ?? order.status}
                    </span>
                  </div>

                  {order.scheduledFor && (
                    <p className="mt-2 inline-flex rounded-lg bg-terracotta/10 px-2 py-1 text-[10px] font-bold text-terracotta-deep">
                      Programado {scheduledLabel(order.scheduledFor)}
                    </p>
                  )}

                  <div className="mt-2 space-y-1 border-t border-sand/70 pt-2">
                    {items.length > 0 ? (
                      items.map((item, index) => (
                        <div
                          key={`${order.id}-${index}`}
                          className="flex items-start justify-between gap-2 text-xs"
                        >
                          <span className="min-w-0 text-espresso/80">
                            <span className="font-bold text-tonel">
                              {item.quantity}×
                            </span>{" "}
                            {item.title}
                            {item.optionTitle ? (
                              <span className="block pl-5 text-[10px] text-espresso/75">
                                {item.optionTitle}
                              </span>
                            ) : null}
                          </span>
                          <span className="shrink-0 font-semibold text-espresso/75">
                            {formatMoney(item.subtotal)}
                          </span>
                        </div>
                      ))
                    ) : (
                      <p className="text-xs text-espresso/75">
                        Sin artículos registrados.
                      </p>
                    )}
                  </div>

                  {order.notes && (
                    <p className="mt-2 rounded-lg bg-amber/10 px-2.5 py-1.5 text-[11px] leading-relaxed text-espresso/80">
                      {order.notes}
                    </p>
                  )}

                  <div className="mt-2 flex items-center justify-between border-t border-sand/70 pt-2">
                    <span className="text-[10px] font-bold uppercase tracking-[0.16em] text-espresso/75">
                      Total
                    </span>
                    <span className="font-display text-lg font-semibold text-tonel">
                      {formatMoney(order.price)}
                    </span>
                  </div>

                  <div className="mt-3 flex items-center gap-2">
                    {action && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => onStatusChange(order, action.next)}
                        className={`inline-flex min-h-10 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-2 text-xs font-bold text-white transition disabled:opacity-60 ${
                          action.next === "paid"
                            ? "bg-olive hover:bg-olive/90"
                            : "bg-tonel hover:bg-tonel-deep"
                        }`}
                      >
                        {pending ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : action.next === "paid" ? (
                          <Banknote className="h-4 w-4 shrink-0" />
                        ) : (
                          <Check className="h-4 w-4 shrink-0" />
                        )}
                        {action.label}
                      </button>
                    )}
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => setCancelTarget(order)}
                      className="inline-flex min-h-10 shrink-0 items-center justify-center gap-1 whitespace-nowrap rounded-full border-2 border-terracotta-deep bg-terracotta/5 px-3.5 py-2 text-xs font-bold text-terracotta-deep transition hover:bg-terracotta/15 disabled:opacity-60"
                    >
                      <X className="h-4 w-4 shrink-0" />
                      Cancelar pedido
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {cancelTarget && (
        <ConfirmDialog
          title="¿Cancelar este pedido?"
          message={`El pedido de ${
            cancelTarget.customerName ||
            cancelTarget.userEmail ||
            "este cliente"
          } por ${formatMoney(cancelTarget.price)} no contará en las ventas. Puedes reactivarlo si fue un error.`}
          confirmLabel="Sí, cancelar pedido"
          onCancel={() => setCancelTarget(null)}
          onConfirm={() => {
            const order = cancelTarget;
            setCancelTarget(null);
            onStatusChange(order, "cancelled");
          }}
        />
      )}
    </section>
  );
};
