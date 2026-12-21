import type { OrderType } from "@/types/types";
import { ArrowUpRight, ExternalLink, Globe } from "lucide-react";
import Link from "next/link";

import { formatMoney } from "@/lib/money";
import { orderRef, orderTime, scheduledLabel } from "@/lib/orders";

type OnlineOrdersStripProps = {
  openOnlineOrders: OrderType[];
  pendingOnlineOrders: OrderType[];
  readyOnlineOrders: OrderType[];
  isLoaded: boolean;
  hasError: boolean;
  onRetry: () => void;
};

export const OnlineOrdersStrip = ({
  openOnlineOrders,
  pendingOnlineOrders,
  readyOnlineOrders,
  isLoaded,
  hasError,
  onRetry,
}: OnlineOrdersStripProps) => (
  <section className="mt-3 flex flex-wrap shrink-0 items-center gap-2 rounded-2xl border border-sand bg-white/75 p-2.5 shadow-sm sm:flex-nowrap sm:gap-3">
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
        <p className="text-[9px] font-semibold text-espresso/65">
          Pedidos en línea
        </p>
        <p className="truncate text-xs font-semibold text-tonel">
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
            className="shrink-0 rounded-lg bg-tonel px-2.5 py-1 text-[9px] font-semibold text-cream"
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
                className={`w-40 shrink-0 rounded-lg border px-2 py-1.5 ${
                  isReady
                    ? "border-amber/35 bg-amber/5"
                    : "border-sand bg-cream/60"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <p className="truncate text-[10px] font-semibold text-tonel">
                    {order.customerName ||
                      order.userEmail ||
                      "Cliente en línea"}
                  </p>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[8px] font-semibold ${
                      isReady
                        ? "bg-amber/15 text-espresso/65"
                        : "bg-terracotta/10 text-terracotta-deep"
                    }`}
                  >
                    {isReady ? "Listo" : "Pend."}
                  </span>
                </div>
                <p className="truncate text-[9px] text-espresso/65">
                  #{orderRef(order.id)} · {orderTime(order.createdAt)} ·{" "}
                  {formatMoney(order.price)} · {itemCount} art.
                </p>
                {order.scheduledFor && (
                  <p className="truncate text-[9px] font-semibold text-terracotta-deep">
                    Prog. {scheduledLabel(order.scheduledFor)}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>

    <div className="ml-auto flex shrink-0 items-center gap-1 sm:ml-0">
      <Link
        href="/"
        className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-tonel/15 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-tonel transition-colors hover:bg-sand"
      >
        Sitio
        <ExternalLink className="h-4 w-4" />
      </Link>
      <Link
        href="/admin/orders"
        className="inline-flex min-h-10 items-center gap-1 rounded-lg border border-tonel/15 bg-white px-2.5 py-1.5 text-[10px] font-semibold text-tonel transition-colors hover:bg-sand"
      >
        Sala
        <ArrowUpRight className="h-4 w-4" />
      </Link>
    </div>
  </section>
);
