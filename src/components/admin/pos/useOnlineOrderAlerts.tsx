import type { OrderType } from "@/types/types";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { toast } from "react-toastify";

import { formatMoney } from "@/lib/money";
import { orderTime } from "@/lib/orders";

const SOUND_PREF_KEY = "tonel-pos-sound";
// Upper bound on remembered alerted order ids (FIFO eviction beyond this).
const SEEN_CAP = 200;

const subscribeNoop = () => () => undefined;

// External-store snapshot for the persisted preference: server renders the
// default (sound on); the client reads localStorage. The toggle below
// overrides via local state (and writes the pref back).
const getStoredSoundPref = (): boolean => {
  try {
    return window.localStorage.getItem(SOUND_PREF_KEY) !== "off";
  } catch {
    return true;
  }
};

const getServerSoundPref = (): boolean => true;

const IncomingOrderToast = ({ order }: { order: OrderType }) => {
  const itemCount = (order.products ?? []).reduce(
    (sum, item) => sum + Number(item.quantity || 0),
    0
  );

  return (
    <div className="min-w-0">
      <p className="font-display text-base font-semibold leading-tight text-tonel">
        Nuevo pedido en línea
      </p>
      <p className="mt-1 text-xs text-espresso/60">
        {order.customerName || order.userEmail || "Cliente"} ·{" "}
        {formatMoney(order.price)}
      </p>
      <p className="mt-0.5 text-[11px] text-espresso/65">
        {itemCount} {itemCount === 1 ? "artículo" : "artículos"} ·{" "}
        {orderTime(order.createdAt)}
      </p>
      <Link
        href="/admin/orders"
        className="mt-2 inline-flex min-h-10 items-center gap-1 rounded-lg bg-tonel px-3 py-1.5 text-[11px] font-semibold text-cream transition-colors hover:bg-tonel-deep"
      >
        Ver en órdenes
        <ArrowUpRight className="h-3 w-3" />
      </Link>
    </div>
  );
};

/**
 * Online-order alerts for the POS: sound preference (persisted in
 * localStorage), the alert chime, and toast notifications for newly seen
 * open orders. `seenOnlineOrders` is pruned each cycle to the currently
 * open order ids, so ids of closed orders do not accumulate forever
 * (and a re-opened id alerts again).
 */
export const useOnlineOrderAlerts = ({
  onlineOrders,
  isLoaded,
}: {
  onlineOrders: OrderType[] | undefined;
  isLoaded: boolean;
}) => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const seenOnlineOrders = useRef<Set<string> | null>(null);
  const storedSoundEnabled = useSyncExternalStore(
    subscribeNoop,
    getStoredSoundPref,
    getServerSoundPref
  );
  const [soundOverride, setSoundOverride] = useState<boolean | null>(null);
  const soundEnabled = soundOverride ?? storedSoundEnabled;

  const getAudioContext = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!audioContextRef.current) {
      audioContextRef.current = new window.AudioContext();
    }
    return audioContextRef.current;
  }, []);

  const playAlert = useCallback(() => {
    if (!soundEnabled) return;

    try {
      const context = getAudioContext();
      if (!context) return;
      if (context.state === "suspended") {
        void context.resume();
      }

      const start = context.currentTime + 0.01;
      [0, 0.18].forEach((offset, index) => {
        const oscillator = context.createOscillator();
        const gain = context.createGain();
        oscillator.type = "sine";
        oscillator.frequency.setValueAtTime(
          index === 0 ? 660 : 880,
          start + offset
        );
        gain.gain.setValueAtTime(0.0001, start + offset);
        gain.gain.exponentialRampToValueAtTime(
          0.2,
          start + offset + 0.025
        );
        gain.gain.exponentialRampToValueAtTime(
          0.0001,
          start + offset + 0.24
        );
        oscillator.connect(gain);
        gain.connect(context.destination);
        oscillator.start(start + offset);
        oscillator.stop(start + offset + 0.26);
      });
    } catch (error) {
      console.warn("No se pudo reproducir la alerta.", error);
    }
  }, [getAudioContext, soundEnabled]);

  useEffect(() => {
    const unlock = () => {
      try {
        void getAudioContext()?.resume();
      } catch {
        // Audio is optional; ignore browser restrictions.
      }
    };

    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, [getAudioContext]);

  useEffect(() => {
    if (!isLoaded || !onlineOrders) return;

    const currentIds = new Set(onlineOrders.map((order) => order.id));

    if (seenOnlineOrders.current === null) {
      seenOnlineOrders.current = currentIds;
      return;
    }

    const seen = seenOnlineOrders.current;
    const newOrders = onlineOrders.filter((order) => !seen.has(order.id));

    if (newOrders.length > 0) {
      playAlert();
    }

    newOrders.forEach((order) => {
      toast.info(<IncomingOrderToast order={order} />, {
        toastId: `online-order-${order.id}`,
        autoClose: 9000,
      });
    });

    // Remember every alerted id (payloads are capped at limit=20, so
    // replacing the set each cycle would re-alert orders that briefly
    // fall out of the window). Bound memory with a FIFO cap instead:
    // evict oldest ids beyond SEEN_CAP.
    const nextSeen = new Set([...seen, ...currentIds]);
    while (nextSeen.size > SEEN_CAP) {
      const oldest = nextSeen.values().next().value;
      if (oldest === undefined) break;
      nextSeen.delete(oldest);
    }
    seenOnlineOrders.current = nextSeen;
  }, [onlineOrders, isLoaded, playAlert]);

  const toggleSound = useCallback(() => {
    const next = !soundEnabled;
    setSoundOverride(next);
    try {
      localStorage.setItem(SOUND_PREF_KEY, next ? "on" : "off");
    } catch {
      // Storage unavailable — the in-memory toggle still applies.
    }
    if (next) playAlert();
  }, [soundEnabled, playAlert]);

  const openOnlineOrders = useMemo(() => onlineOrders ?? [], [onlineOrders]);
  const pendingOnlineOrders = useMemo(
    () => openOnlineOrders.filter((order) => order.status === "pending"),
    [openOnlineOrders]
  );
  const readyOnlineOrders = useMemo(
    () => openOnlineOrders.filter((order) => order.status === "ready"),
    [openOnlineOrders]
  );

  return {
    soundEnabled,
    toggleSound,
    playAlert,
    openOnlineOrders,
    pendingOnlineOrders,
    readyOnlineOrders,
  };
};
