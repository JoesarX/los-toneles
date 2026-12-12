import type { CartItemType, ProductType } from "@/types/types";
import { useMemo, useState } from "react";

import { fromCents, parseTenderInput, toCents } from "@/lib/money";
import { itemKey } from "@/utils/store";

/**
 * POS cart + tender state.
 *
 * Money invariants:
 * - A line's `subtotal` is ALWAYS `price * quantity` (never accumulated
 *   incrementally — the old add-merge could drift from changeQuantity).
 * - Totals are derived in integer cents: `totalCents` sums
 *   `toCents(unit price) * quantity` per line, `tenderCents` comes from
 *   `parseTenderInput`, so exact cash (`tenderCents === totalCents`)
 *   validates — e.g. a 0.10 + 0.20 cart against a "0.30" tender.
 * - `cashGiven` stays a string because it is the literal text of the
 *   tender input (partial typing like "12." must survive); every numeric
 *   use goes through `parseTenderInput`.
 *
 * Page-level resets (customer, notes, lastOrder, editingOrder, search
 * focus) intentionally stay in the page; `resetSale` here covers only
 * cart + tender.
 */
export const normalizePosItems = (items: CartItemType[]): CartItemType[] =>
  items.map((item) => {
    const quantity = Math.max(1, Number(item.quantity) || 1);
    const price = Number(item.price) || 0;
    return { ...item, quantity, price, subtotal: price * quantity };
  });

export const usePosCart = () => {
  const [cart, setCart] = useState<CartItemType[]>([]);
  const [cashGiven, setCashGiven] = useState("");
  const [billCounts, setBillCounts] = useState<Record<number, number>>({});

  const totalCents = useMemo(
    () =>
      cart.reduce(
        (sum, item) =>
          sum + (toCents(item.price) ?? 0) * (Number(item.quantity) || 0),
        0
      ),
    [cart]
  );
  const cartItemCount = useMemo(
    () => cart.reduce((sum, item) => sum + Number(item.quantity || 0), 0),
    [cart]
  );

  const tenderCents = parseTenderInput(cashGiven);
  const cashValid = tenderCents !== null && tenderCents >= totalCents;
  const changeCents = cashValid && tenderCents !== null ? tenderCents - totalCents : 0;

  const addItem = (
    product: ProductType,
    option?: { title: string; additionalPrice: number }
  ) => {
    const price = Number(option ? option.additionalPrice : product.price);
    const safePrice = Number.isFinite(price) ? price : 0;
    const optionTitle = option?.title;
    const key = optionTitle ? `${product.id}-${optionTitle}` : product.id;

    setCart((current) => {
      const existing = current.find((item) => itemKey(item) === key);
      if (existing) {
        return current.map((item) => {
          if (itemKey(item) !== key) return item;
          const quantity = item.quantity + 1;
          return {
            ...item,
            quantity,
            subtotal: Number(item.price) * quantity,
          };
        });
      }
      return [
        ...current,
        {
          id: product.id,
          title: product.title,
          img: product.img,
          price: safePrice,
          subtotal: safePrice,
          quantity: 1,
          ...(optionTitle ? { optionTitle } : {}),
        },
      ];
    });
  };

  const changeQuantity = (item: CartItemType, delta: number) => {
    setCart((current) =>
      current.flatMap((line) => {
        if (itemKey(line) !== itemKey(item)) return [line];
        const quantity = line.quantity + delta;
        if (quantity <= 0) return [];
        return [
          {
            ...line,
            quantity,
            subtotal: Number(line.price) * quantity,
          },
        ];
      })
    );
  };

  const removeItem = (item: CartItemType) => {
    setCart((current) =>
      current.filter((line) => itemKey(line) !== itemKey(item))
    );
  };

  const clearCart = () => setCart([]);

  const setCashInput = (raw: string) => {
    setBillCounts({});
    setCashGiven(raw.replace(/[^0-9.]/g, ""));
  };

  // Bill buttons operate on partially typed tender ("12.", "12.345"):
  // strict parsing rejects those, so fall back to a lenient numeric read
  // (rounded to cents) instead of discarding what was typed.
  const lenientTenderCents = (raw: string): number => {
    const strict = parseTenderInput(raw);
    if (strict !== null) return strict;
    const numeric = Number(raw);
    return Number.isFinite(numeric) && numeric >= 0
      ? Math.round(numeric * 100)
      : 0;
  };

  const addBill = (bill: number) => {
    setBillCounts((current) => ({
      ...current,
      [bill]: (current[bill] ?? 0) + 1,
    }));
    setCashGiven((current) => {
      const base = lenientTenderCents(current);
      return String(fromCents(Math.max(0, base + bill * 100)));
    });
  };

  const removeBill = (bill: number) => {
    setBillCounts((current) => {
      const count = current[bill] ?? 0;
      if (count <= 0) return current;

      const next = { ...current };
      if (count === 1) {
        delete next[bill];
      } else {
        next[bill] = count - 1;
      }
      return next;
    });
    setCashGiven((current) => {
      const base = lenientTenderCents(current);
      return String(fromCents(Math.max(0, base - bill * 100)));
    });
  };

  const clearCash = () => {
    setBillCounts({});
    setCashGiven("");
  };

  const setExactCash = () => {
    setBillCounts({});
    setCashGiven(totalCents > 0 ? String(fromCents(totalCents)) : "");
  };

  /** Set the tender from a lempira amount (e.g. editing a past sale). */
  const setTenderFromAmount = (amount: number) => {
    setBillCounts({});
    setCashGiven(String(amount));
  };

  /** Cart + tender reset only; page-level fields reset in the page. */
  const resetSale = () => {
    setCart([]);
    setCashGiven("");
    setBillCounts({});
  };

  return {
    cart,
    setCart,
    addItem,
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
    resetSale,
    totalCents,
    tenderCents,
    changeCents,
    cashValid,
    cartItemCount,
    // Lempiras aliases for display / legacy payload fields.
    total: fromCents(totalCents),
    cashValue: tenderCents === null ? 0 : fromCents(tenderCents),
    change: fromCents(changeCents),
  };
};
