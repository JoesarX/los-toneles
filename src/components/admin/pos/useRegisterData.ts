import type { CashSessionSummary, OrderType, ProductType } from "@/types/types";
import { useQuery } from "@tanstack/react-query";

const ONLINE_ORDERS_POLL_MS = 10_000;
const HISTORY_POLL_MS = 30_000;
const ONLINE_ORDERS_LIMIT = 20;
const HISTORY_LIMIT = 40;

/** All register-page queries (products, online orders, history, cash). */
export const useRegisterData = ({
  historyOpen,
}: {
  historyOpen: boolean;
  cashOpen: boolean;
}) => {
  const {
    data: products = [],
    isLoading: productsLoading,
    isError: productsError,
    refetch: refetchProducts,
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
        `/api/orders?source=online&open=true&limit=${ONLINE_ORDERS_LIMIT}`,
        { cache: "no-store" }
      );
      if (!response.ok) {
        throw new Error("No se pudieron cargar los pedidos en línea.");
      }
      return response.json();
    },
    refetchInterval: ONLINE_ORDERS_POLL_MS,
    refetchOnWindowFocus: true,
  });

  const {
    data: historyOrders = [],
    isLoading: historyLoading,
    refetch: refetchHistory,
  } = useQuery<OrderType[]>({
    queryKey: ["register-history"],
    queryFn: async () => {
      const response = await fetch(
        `/api/orders?source=register&limit=${HISTORY_LIMIT}`,
        { cache: "no-store" }
      );
      if (!response.ok) {
        throw new Error("No se pudo cargar el historial.");
      }
      return response.json();
    },
    enabled: historyOpen,
    refetchInterval: historyOpen ? HISTORY_POLL_MS : false,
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
    // Always loaded: the header shows whether a caja is open.
    refetchOnMount: "always",
    refetchInterval: 30_000,
    refetchOnWindowFocus: true,
  });

  return {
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
  };
};
