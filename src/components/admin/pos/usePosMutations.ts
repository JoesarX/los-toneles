import type { CartItemType, OrderType } from "@/types/types";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "react-toastify";

import { toastWithUndo } from "@/components/admin/undoToast";
import { spanishErrorMessage } from "@/lib/api-errors";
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
      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          spanishErrorMessage(
            body?.message,
            response.status,
            "No se pudo actualizar la venta."
          )
        );
      }
      return status;
    },
    onSuccess: async (status, variables) => {
      if (status === "cancelled") {
        toastWithUndo(
          "Venta cancelada. No contará en el cierre de caja.",
          () => {
            updateHistoryStatusMutation.mutate({
              orderId: variables.orderId,
              status: "paid",
            });
          }
        );
      } else {
        toast.success("Venta reactivada.");
      }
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
        throw new Error(
          spanishErrorMessage(
            data?.message,
            response.status,
            "No se pudo actualizar la caja."
          )
        );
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

      const body = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(
          spanishErrorMessage(
            body?.message,
            response.status,
            editingOrder
              ? "No se pudo actualizar la venta."
              : "No se pudo registrar la venta."
          )
        );
      }

      return body as OrderType;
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
