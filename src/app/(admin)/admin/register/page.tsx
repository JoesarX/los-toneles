"use client";

import type { OrderType, ProductType } from "@/types/types";
import { useMutation } from "@tanstack/react-query";
import { useEffect, useRef, useState } from "react";
import { toast } from "react-toastify";

import ConfirmDialog from "@/components/admin/ConfirmDialog";
import { CashSessionModal } from "@/components/admin/pos/CashSessionModal";
import { CartPanel } from "@/components/admin/pos/CartPanel";
import { CatalogPanel } from "@/components/admin/pos/CatalogPanel";
import { OnlineOrdersStrip } from "@/components/admin/pos/OnlineOrdersStrip";
import { OptionPickerModal } from "@/components/admin/pos/OptionPickerModal";
import { OrderHistoryModal } from "@/components/admin/pos/OrderHistoryModal";
import { PosHeader } from "@/components/admin/pos/PosHeader";
import {
  normalizePosItems,
  usePosCart,
} from "@/components/admin/pos/usePosCart";
import { useOnlineOrderAlerts } from "@/components/admin/pos/useOnlineOrderAlerts";
import { usePosMutations } from "@/components/admin/pos/usePosMutations";
import { useRegisterData } from "@/components/admin/pos/useRegisterData";
import { toastWithUndo } from "@/components/admin/undoToast";
import { spanishErrorMessage } from "@/lib/api-errors";
import { formatMoney } from "@/lib/money";
import { orderRef, type OrderStatus } from "@/lib/orders";

const AdminRegisterPage = () => {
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
  const [cancelTarget, setCancelTarget] = useState<OrderType | null>(null);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"catalog" | "cart">("catalog");
  const draftLoadedRef = useRef(false);

  const {
    products,
    productsLoading,
    productsError,
    refetchProducts,
    onlineOrders,
    onlineOrdersLoaded,
    onlineOrdersError,
    refetchOnlineOrders,
    historyOrders,
    historyLoading,
    refetchHistory,
    cashSession,
    cashLoading,
    cashError,
    refetchCash,
  } = useRegisterData({ historyOpen, cashOpen });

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

  // Persist an in-progress sale locally so an accidental refresh does
  // not lose it (not persisted while editing an existing sale).
  useEffect(() => {
    // Deferred so the restore is not a synchronous setState cascade;
    // the save effect below stays out of the way until this runs.
    queueMicrotask(() => {
      try {
        const raw = window.localStorage.getItem("tonel-pos-draft");
        if (raw) {
          const draft = JSON.parse(raw) as {
            cart?: unknown;
            customerName?: unknown;
            notes?: unknown;
          };
          if (Array.isArray(draft.cart) && draft.cart.length > 0) {
            setCart(normalizePosItems(draft.cart as never));
            setMobileTab("cart");
          }
          if (typeof draft.customerName === "string") {
            setCustomerName(draft.customerName);
          }
          if (typeof draft.notes === "string") setNotes(draft.notes);
        }
      } catch {
        // Corrupt draft: ignore and start clean.
      }
      draftLoadedRef.current = true;
    });
    // Load once on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!draftLoadedRef.current || editingOrder) return;
    try {
      if (cart.length === 0 && !customerName && !notes) {
        window.localStorage.removeItem("tonel-pos-draft");
        return;
      }
      window.localStorage.setItem(
        "tonel-pos-draft",
        JSON.stringify({ cart, customerName, notes })
      );
    } catch {
      // Storage unavailable: draft just lives in memory.
    }
  }, [cart, customerName, notes, editingOrder]);

  const handleOrderSuccess = (order: OrderType) => {
    setLastOrder(order);
    resetCartSale();
    setCustomerName("");
    setNotes("");
    setEditingOrder(null);
    setMobileTab("catalog");
    try {
      window.localStorage.removeItem("tonel-pos-draft");
    } catch {
      // ignore
    }
  };

  const handleClearCartRequest = () => {
    if (cart.length > 0) setClearConfirmOpen(true);
  };

  const handleClearCartConfirm = () => {
    const snapshot = {
      cart: [...cart],
      customerName,
      notes,
    };
    setClearConfirmOpen(false);
    clearCart();
    setCustomerName("");
    setNotes("");
    toastWithUndo("Venta vaciada.", () => {
      setCart(snapshot.cart);
      setCustomerName(snapshot.customerName);
      setNotes(snapshot.notes);
      setMobileTab("cart");
    });
  };

  const {
    submitOrder,
    updateHistoryStatus,
    historyPendingId,
    saveCash,
    cashSaving,
    cashStarting,
    setCashStarting,
    cashCounted,
    setCashCounted,
    cashNotes,
    setCashNotes,
  } = usePosMutations({
    cart,
    totalCents,
    tenderCents,
    changeCents,
    customerName,
    notes,
    editingOrder,
    refetchHistory,
    refetchCash,
    onOrderSuccess: handleOrderSuccess,
    onCashClosed: () => setCashOpen(false),
  });

  // Online-order status changes from inside the POS (expandable strip),
  // so cashiers never have to leave the register to work the queue.
  const onlineStatusMutation = useMutation({
    mutationFn: async ({
      order,
      next,
    }: {
      order: OrderType;
      next: OrderStatus;
      isUndo?: boolean;
    }) => {
      const response = await fetch(`/api/orders/${order.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          spanishErrorMessage(
            body?.message,
            response.status,
            "No se pudo actualizar el pedido."
          )
        );
      }
      return body;
    },
    onSuccess: async (_data, variables) => {
      await refetchOnlineOrders();
      const { order, next } = variables;
      if (next === "cancelled" && !variables.isUndo) {
        const prevStatus = order.status as OrderStatus;
        toastWithUndo("Pedido cancelado. No contará en las ventas.", () => {
          onlineStatusMutation.mutate({
            order: { ...order, status: "cancelled" },
            next: prevStatus === "cancelled" ? "pending" : prevStatus,
            isUndo: true,
          });
        });
        return;
      }
      toast.success(
        variables.isUndo
          ? "Pedido reactivado."
          : next === "ready"
            ? "Pedido listo."
            : "Pedido cobrado."
      );
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const handleOnlineStatusChange = (
    order: OrderType,
    next: OrderStatus,
    options?: { isUndo?: boolean }
  ) => {
    onlineStatusMutation.mutate({ order, next, isUndo: options?.isUndo });
  };

  const addItem = (
    product: ProductType,
    option?: { title: string; additionalPrice: number }
  ) => {
    setLastOrder(null);
    addCartItem(product, option);
    setOptionProduct(null);
    // On phones, jump straight to the sale so the total/change is visible.
    setMobileTab("cart");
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
    setMobileTab("catalog");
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
    setMobileTab("cart");
    setCart(items);
    setCustomerName(order.customerName ?? "");
    setNotes(order.notes ?? "");
    setTenderFromAmount(order.amountPaid ?? order.price);
    setLastOrder(null);
    setHistoryOpen(false);
    setTimeout(() => searchRef.current?.focus(), 0);
  };

  const cancelSale = (order: OrderType) => {
    setCancelTarget(order);
  };

  return (
    <div className="md:-mx-6 md:-my-6 md:flex md:h-[100dvh] md:flex-col md:overflow-hidden md:px-4 md:py-3 lg:-mx-8 lg:px-6">
      <PosHeader
        soundEnabled={soundEnabled}
        cashIsOpen={cashSession !== null && cashSession !== undefined}
        onToggleSound={toggleSound}
        onOpenHistory={() => setHistoryOpen(true)}
        onOpenCash={() => setCashOpen(true)}
      />

      <OnlineOrdersStrip
        openOnlineOrders={openOnlineOrders}
        pendingOnlineOrders={pendingOnlineOrders}
        readyOnlineOrders={readyOnlineOrders}
        isLoaded={onlineOrdersLoaded}
        hasError={onlineOrdersError}
        onRetry={() => void refetchOnlineOrders()}
        onStatusChange={handleOnlineStatusChange}
        pendingOrderId={onlineStatusMutation.variables?.order.id ?? null}
      />

      <div className="mt-3 grid shrink-0 grid-cols-2 gap-2 md:hidden">
        <button
          type="button"
          onClick={() => setMobileTab("catalog")}
          aria-pressed={mobileTab === "catalog"}
          className={`min-h-11 rounded-full text-sm font-bold transition ${
            mobileTab === "catalog"
              ? "bg-tonel text-cream"
              : "border border-tonel/20 bg-white/80 text-tonel hover:bg-sand"
          }`}
        >
          Catálogo
        </button>
        <button
          type="button"
          onClick={() => setMobileTab("cart")}
          aria-pressed={mobileTab === "cart"}
          className={`min-h-11 rounded-full text-sm font-bold transition ${
            mobileTab === "cart"
              ? "bg-tonel text-cream"
              : "border border-tonel/20 bg-white/80 text-tonel hover:bg-sand"
          }`}
        >
          Venta{cartItemCount > 0 ? ` (${cartItemCount})` : ""}
        </button>
      </div>

      <div className="mt-3 grid min-h-0 flex-1 items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_340px] lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_380px]">
        <div
          className={`min-h-0 min-w-0 md:h-full ${mobileTab === "catalog" ? "block" : "hidden md:block"}`}
        >
          <CatalogPanel
            products={products}
            search={search}
            onSearchChange={setSearch}
            activeCategory={activeCategory}
            onCategoryChange={setActiveCategory}
            isLoading={productsLoading}
            isError={productsError}
            onRetry={() => void refetchProducts()}
            onAddProduct={addProduct}
            searchRef={searchRef}
          />
        </div>
        <div
          className={`min-h-0 min-w-0 md:h-full ${mobileTab === "cart" ? "block" : "hidden md:block"}`}
        >
          <CartPanel
          editingOrder={editingOrder}
          onDiscardEdit={resetSale}
          cart={cart}
          cartItemCount={cartItemCount}
          lastOrder={lastOrder}
          onNewSale={resetSale}
          onClearCart={handleClearCartRequest}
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
          onReactivate={(order) => updateHistoryStatus(order, "paid")}
        />
      )}

      {clearConfirmOpen && (
        <ConfirmDialog
          title="¿Vaciar la venta actual?"
          message="Se quitarán todos los artículos de esta venta. Puedes deshacerlo con el aviso que aparece después."
          confirmLabel="Sí, vaciar venta"
          onCancel={() => setClearConfirmOpen(false)}
          onConfirm={handleClearCartConfirm}
        />
      )}

      {cancelTarget && (
        <ConfirmDialog
          title="¿Cancelar esta venta?"
          message={`La venta #${orderRef(cancelTarget.id)} por ${formatMoney(cancelTarget.price)} no contará en el cierre de caja ni en las estadísticas. Si fue un error, puedes reactivarla desde el historial.`}
          confirmLabel="Sí, cancelar venta"
          onCancel={() => setCancelTarget(null)}
          onConfirm={() => {
            const order = cancelTarget;
            setCancelTarget(null);
            updateHistoryStatus(order, "cancelled");
          }}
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
          isSaving={cashSaving}
          onSave={(action) => saveCash(action)}
        />
      )}
    </div>
  );
};

export default AdminRegisterPage;
