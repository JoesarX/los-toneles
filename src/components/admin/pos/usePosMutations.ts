import type { CartItemType, OrderType } from "@/types/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import { fromCents, parseTenderInput } from "@/lib/money";

type UsePosMutationsArgs = {
  cart: CartItemType[];
  totalCents: number;
  tenderCents: number | null;
  changeCents: number;
  customerName: string;
  notes: string;
  editingOrder: OrderType | null;
  refetchHistory: () => Promise<unknown>;
  refetchCash: () => Promise<unknown>;
  onOrderSuccess: (order: OrderType) => void;
  onCashClosed: () => void;
};

/**
 * Register mutations: submit/edit sale, history status changes, and
 * cash-session open/close. Owns the cash-session form fields. Payload
 * shapes are unchanged from the pre-refactor hand-rolled fetches.
 */
export const usePosMutations = ({
  cart,
  totalCents,
  tenderCents,
  changeCents,
  customerName,
  notes,
  editingOrder,
  refetchHistory,
  refetchCash,
  onOrderSuccess,
  onCashClosed,
}: UsePosMutationsArgs) => {
  const queryClient = useQueryClient();
  const [cashStarting, setCashStarting] = useState("0");
  const [cashCounted, setCashCounted] = useState("");
  const [cashNotes, setCashNotes] = useState("");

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
        onCashClosed();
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
      onOrderSuccess(order);
      toast.success(editingOrder ? "Venta actualizada." : "Venta registrada.");
      queryClient.invalidateQueries({ queryKey: ["register-history"] });
      queryClient.invalidateQueries({ queryKey: ["cash-session"] });
    },
    onError: (error: Error) => {
      toast.error(error.message);
    },
  });

  return {
    submitOrder,
    updateHistoryStatus,
    historyPendingId,
    saveCash,
    cashSaving: saveCashMutation.isPending,
    cashStarting,
    setCashStarting,
    cashCounted,
    setCashCounted,
    cashNotes,
    setCashNotes,
  };
};
