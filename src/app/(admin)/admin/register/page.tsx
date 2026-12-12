"use client";

import type { OrderType, ProductType } from "@/types/types";
import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import {
  ArrowUpRight,
  Banknote,
  History,
  Store,
  Volume2,
  VolumeX,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRef, useState } from "react";
import { toast } from "react-toastify";

import { CashSessionModal } from "@/components/admin/pos/CashSessionModal";
import { CartPanel } from "@/components/admin/pos/CartPanel";
import { CatalogPanel } from "@/components/admin/pos/CatalogPanel";
import { OnlineOrdersStrip } from "@/components/admin/pos/OnlineOrdersStrip";
import { OptionPickerModal } from "@/components/admin/pos/OptionPickerModal";
import { OrderHistoryModal } from "@/components/admin/pos/OrderHistoryModal";
import {
  normalizePosItems,
  usePosCart,
} from "@/components/admin/pos/usePosCart";
import { useOnlineOrderAlerts } from "@/components/admin/pos/useOnlineOrderAlerts";
import { formatMoney, fromCents, parseTenderInput } from "@/lib/money";
import { orderRef } from "@/lib/orders";
import type { CashSessionSummary } from "@/types/types";


const AdminRegisterPage = () => {
  const queryClient = useQueryClient();
  const searchRef = useRef<HTMLInputElement>(null);
  const [search, setSearch] = useState("");
  const [activeCategory, setActiveCategory] = useState("Todo");
  const [optionProduct, setOptionProduct] = useState<ProductType | null>(null);
  const [customerName, setCustomerName] = useState("");
  const [notes, setNotes] = useState("");
  const [lastOrder, setLastOrder] = useState<OrderType | null>(null);
  const [editingOrder, setEditingOrder] = useState<OrderType | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [cashOpen, setCashOpen] = useState(false);
  const [cashStarting, setCashStarting] = useState("0");
  const [cashCounted, setCashCounted] = useState("");
  const [cashNotes, setCashNotes] = useState("");

  const {
    data: products = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<ProductType[]>({
    queryKey: ["register-products"],
    queryFn: async () => {
      const response = await fetch("/api/products", { cache: "no-store" });
      if (!response.ok) throw new Error("No se pudieron cargar los productos.");
      return response.json();
    },
  });

  const {
    data: onlineOrders,
    isSuccess: onlineOrdersLoaded,
    isError: onlineOrdersError,
    refetch: refetchOnlineOrders,
  } = useQuery<OrderType[]>({
    queryKey: ["register-online-orders"],
    queryFn: async () => {
      const response = await fetch(
        "/api/orders?source=online&open=true&limit=20",
        { cache: "no-store" }
      );
      if (!response.ok) {
        throw new Error("No se pudieron cargar los pedidos en línea.");
      }
      return response.json();
    },
    refetchInterval: 10000,
    refetchOnWindowFocus: true,
  });

  const {
    data: historyOrders = [],
    isLoading: historyLoading,
    refetch: refetchHistory,
  } = useQuery<OrderType[]>({
    queryKey: ["register-history"],
    queryFn: async () => {
      const response = await fetch("/api/orders?source=register&limit=40", {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("No se pudo cargar el historial.");
      }
      return response.json();
    },
    enabled: historyOpen,
    refetchInterval: historyOpen ? 30000 : false,
    refetchOnWindowFocus: true,
  });

  const {
    data: cashSession,
    isLoading: cashLoading,
    isError: cashError,
    refetch: refetchCash,
  } = useQuery<CashSessionSummary | null>({
    queryKey: ["cash-session"],
    queryFn: async () => {
      const response = await fetch("/api/admin/cash-session", {
        cache: "no-store",
      });
      if (!response.ok) {
        throw new Error("No se pudo consultar la caja.");
      }
      const data = await response.json();
      return data.session ?? null;
    },
    enabled: cashOpen,
    refetchOnMount: "always",
  });

  const {
    soundEnabled,
    toggleSound,
    openOnlineOrders,
    pendingOnlineOrders,
    readyOnlineOrders,
  } = useOnlineOrderAlerts({
    onlineOrders,
    isLoaded: onlineOrdersLoaded,
  });

  const {
    cart,
    setCart,
    addItem: addCartItem,
    changeQuantity,
    removeItem,
    clearCart,
    cashGiven,
    billCounts,
    setCashInput,
    addBill,
    removeBill,
    clearCash,
    setExactCash,
    setTenderFromAmount,
    resetSale: resetCartSale,
    totalCents,
    tenderCents,
    changeCents,
    cashValid,
    cartItemCount,
  } = usePosCart();


  const addItem = (
    product: ProductType,
    option?: { title: string; additionalPrice: number }
  ) => {
    setLastOrder(null);
    addCartItem(product, option);
    setOptionProduct(null);
  };

  const addProduct = (product: ProductType) => {
    if (product.isSoldOut) {
      toast.info(`${product.title} está agotado por hoy.`);
      return;
    }
    if (product.options && product.options.length > 0) {
      setOptionProduct(product);
      return;
    }
    addItem(product);
  };

  const resetSale = () => {
    resetCartSale();
    setCustomerName("");
    setNotes("");
    setLastOrder(null);
    setEditingOrder(null);
    setTimeout(() => searchRef.current?.focus(), 0);
  };

  const startEdit = (order: OrderType) => {
    if (order.status !== "paid") {
      toast.info("Solo puedes editar ventas pagadas.");
      return;
    }

    const items = normalizePosItems(order.products ?? []);

    if (items.length === 0) {
      toast.info("Esta venta no tiene artículos para editar.");
      return;
    }

    setEditingOrder(order);
    setCart(items);
    setCustomerName(order.customerName ?? "");
    setNotes(order.notes ?? "");
    setTenderFromAmount(order.amountPaid ?? order.price);
    setLastOrder(null);
    setHistoryOpen(false);
    setTimeout(() => searchRef.current?.focus(), 0);
  };

  const updateHistoryStatusMutation = useMutation({
    mutationFn: async ({
      orderId,
      status,
    }: {
      orderId: string;
      status: "cancelled" | "paid";
    }) => {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!response.ok) {
        throw new Error("No se pudo actualizar la venta.");
      }
      return status;
    },
    onSuccess: async (status) => {
      toast.success(
        status === "cancelled" ? "Venta cancelada." : "Venta reactivada."
      );
      await refetchHistory();
      queryClient.invalidateQueries({ queryKey: ["cash-session"] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const updateHistoryStatus = (
    order: OrderType,
    status: "cancelled" | "paid"
  ) => {
    updateHistoryStatusMutation.mutate({ orderId: order.id, status });
  };

  const historyPendingId = updateHistoryStatusMutation.isPending
    ? (updateHistoryStatusMutation.variables?.orderId ?? null)
    : null;

  const cancelSale = (order: OrderType) => {
    if (
      !window.confirm(
        `¿Cancelar la venta #${orderRef(order.id)} por ${formatMoney(order.price)}?`
      )
    ) {
      return;
    }
    void updateHistoryStatus(order, "cancelled");
  };

  const saveCashMutation = useMutation({
    mutationFn: async (action: "open" | "close") => {
      const response = await fetch("/api/admin/cash-session", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "open"
            ? {
                action,
                startingCash: fromCents(parseTenderInput(cashStarting) ?? 0),
              }
            : {
                action,
                endingCash: fromCents(parseTenderInput(cashCounted) ?? 0),
                notes: cashNotes,
              }
        ),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.message ?? "No se pudo actualizar la caja.");
      }
      return action;
    },
    onSuccess: async (action) => {
      toast.success(action === "open" ? "Caja abierta." : "Caja cerrada.");
      setCashCounted("");
      setCashNotes("");
      if (action === "close") {
        setCashOpen(false);
      } else {
        setCashStarting("0");
        await refetchCash();
      }
      queryClient.invalidateQueries({ queryKey: ["cash-session"] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  const saveCash = (action: "open" | "close") => {
    saveCashMutation.mutate(action);
  };

  const submitOrder = useMutation({
    mutationFn: async () => {
      const payload = {
        price: fromCents(totalCents),
        products: cart,
        customerName,
        amountPaid: fromCents(tenderCents ?? 0),
        changeGiven: fromCents(changeCents),
        notes,
      };

      const response = await fetch(
        editingOrder ? `/api/orders/${editingOrder.id}` : "/api/orders",
        {
          method: editingOrder ? "PUT" : "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(
            editingOrder
              ? payload
              : { ...payload, status: "paid", source: "register" }
          ),
        }
      );

      if (!response.ok) {
        throw new Error(
          editingOrder
            ? "No se pudo actualizar la venta."
            : "No se pudo registrar la venta."
        );
      }

      return (await response.json()) as OrderType;
    },
    onSuccess: (order) => {
      setLastOrder(order);
      resetCartSale();
      setCustomerName("");
      setNotes("");
      setEditingOrder(null);
      toast.success(
        editingOrder ? "Venta actualizada." : "Venta registrada."
      );
      queryClient.invalidateQueries({ queryKey: ["register-history"] });
      queryClient.invalidateQueries({ queryKey: ["cash-session"] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });


  return (
    <div className="md:-mx-6 md:-my-6 md:flex md:h-[100dvh] md:flex-col md:overflow-hidden md:px-4 md:py-3 lg:-mx-8 lg:px-6">
      <div className="flex shrink-0 items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-tonel text-amber">
            <Store className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <p className="truncate font-display text-lg font-semibold leading-tight text-tonel">
              Registradora
            </p>
            <p className="text-[9px] font-bold uppercase tracking-[0.18em] text-espresso/40">
              Los Toneles · Caja
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <span className="hidden items-center gap-1.5 rounded-full border border-olive/20 bg-olive/10 px-3 py-1.5 text-[10px] font-semibold text-olive xl:inline-flex">
            <Banknote className="h-3.5 w-3.5" />
            Solo efectivo
          </span>
          <button
            type="button"
            onClick={toggleSound}
            className={`inline-flex h-9 w-9 items-center justify-center rounded-full border transition ${
              soundEnabled
                ? "border-olive/20 bg-olive/10 text-olive"
                : "border-tonel/15 bg-white text-espresso/40"
            }`}
            title={soundEnabled ? "Silenciar alertas" : "Activar sonido"}
            aria-label={
              soundEnabled ? "Silenciar alertas" : "Activar sonido"
            }
          >
            {soundEnabled ? (
              <Volume2 className="h-4 w-4" />
            ) : (
              <VolumeX className="h-4 w-4" />
            )}
          </button>
          <button
            type="button"
            onClick={() => setHistoryOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-tonel/15 bg-white px-3 py-2 text-[11px] font-bold text-tonel transition hover:bg-sand"
            title="Historial de ventas"
          >
            <History className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Historial</span>
          </button>
          <button
            type="button"
            onClick={() => setCashOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-tonel/15 bg-white px-3 py-2 text-[11px] font-bold text-tonel transition hover:bg-sand"
            title="Cierre de caja"
          >
            <Wallet className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Caja</span>
          </button>
          <Link
            href="/admin/orders"
            className="inline-flex items-center gap-1.5 rounded-full bg-tonel px-3 py-2 text-[11px] font-bold text-cream transition hover:bg-tonel-deep"
          >
            Salir
            <ArrowUpRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>

      <OnlineOrdersStrip
        openOnlineOrders={openOnlineOrders}
        pendingOnlineOrders={pendingOnlineOrders}
        readyOnlineOrders={readyOnlineOrders}
        isLoaded={onlineOrdersLoaded}
        hasError={onlineOrdersError}
        onRetry={() => void refetchOnlineOrders()}
      />


      <div className="mt-3 grid min-h-0 flex-1 items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_340px] lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <CatalogPanel
          products={products}
          search={search}
          onSearchChange={setSearch}
          activeCategory={activeCategory}
          onCategoryChange={setActiveCategory}
          isLoading={isLoading}
          isError={isError}
          onRetry={() => void refetch()}
          onAddProduct={addProduct}
          searchRef={searchRef}
        />
        <CartPanel
          editingOrder={editingOrder}
          onDiscardEdit={resetSale}
          cart={cart}
          cartItemCount={cartItemCount}
          lastOrder={lastOrder}
          onNewSale={resetSale}
          onClearCart={clearCart}
          onChangeQuantity={changeQuantity}
          onRemoveItem={removeItem}
          totalCents={totalCents}
          tenderCents={tenderCents}
          changeCents={changeCents}
          cashValid={cashValid}
          cashGiven={cashGiven}
          billCounts={billCounts}
          onCashInput={setCashInput}
          onAddBill={addBill}
          onRemoveBill={removeBill}
          onClearCash={clearCash}
          onSetExactCash={setExactCash}
          customerName={customerName}
          onCustomerNameChange={setCustomerName}
          notes={notes}
          onNotesChange={setNotes}
          isSubmitting={submitOrder.isPending}
          onSubmit={() => submitOrder.mutate()}
        />
      </div>

      {optionProduct && (
        <OptionPickerModal
          product={optionProduct}
          onClose={() => setOptionProduct(null)}
          onSelect={(option) => addItem(optionProduct, option)}
        />
      )}

      {historyOpen && (
        <OrderHistoryModal
          orders={historyOrders}
          isLoading={historyLoading}
          pendingId={historyPendingId}
          onClose={() => setHistoryOpen(false)}
          onEdit={startEdit}
          onCancel={cancelSale}
          onReactivate={(order) => void updateHistoryStatus(order, "paid")}
        />
      )}

      {cashOpen && (
        <CashSessionModal
          session={cashSession ?? null}
          isLoading={cashLoading}
          hasError={cashError}
          onRetry={() => void refetchCash()}
          onClose={() => setCashOpen(false)}
          startingCash={cashStarting}
          onStartingCashChange={setCashStarting}
          countedCash={cashCounted}
          onCountedCashChange={setCashCounted}
          notes={cashNotes}
          onNotesChange={setCashNotes}
          isSaving={saveCashMutation.isPending}
          onSave={(action) => void saveCash(action)}
        />
      )}
    </div>
  );
};

export default AdminRegisterPage;
