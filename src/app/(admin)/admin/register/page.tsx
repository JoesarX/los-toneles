"use client";

import type { OrderType, ProductType } from "@/types/types";
import { useRef, useState } from "react";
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
import { formatMoney } from "@/lib/money";
import { orderRef } from "@/lib/orders";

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

  const handleOrderSuccess = (order: OrderType) => {
    setLastOrder(order);
    resetCartSale();
    setCustomerName("");
    setNotes("");
    setEditingOrder(null);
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

  const cancelSale = (order: OrderType) => {
    setCancelTarget(order);
  };

  return (
    <div className="md:-mx-6 md:-my-6 md:flex md:h-[100dvh] md:flex-col md:overflow-hidden md:px-4 md:py-3 lg:-mx-8 lg:px-6">
      <PosHeader
        soundEnabled={soundEnabled}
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
      />

      <div className="mt-3 grid min-h-0 flex-1 items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_340px] lg:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[minmax(0,1fr)_380px]">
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
          onReactivate={(order) => updateHistoryStatus(order, "paid")}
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
