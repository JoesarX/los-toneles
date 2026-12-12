# Phase 04 — Cart integrity & client money unification

- **Fixes:** H1, H2 (client half).
- **Depends on:** 03 (money module + server contract exist). **Parallel with:** nothing
  (touches store + 4 pages). **Blocks:** 07.
- **Agents:** one `general` implementer; reviewer per commit. `explore` may snapshot
  current `formatMoney` copies first (read-only, disjoint).
- **Est.:** M.

## Goal
Cart totals are *derived* (never persisted increments), prices revalidate against the
server contract from Phase 03, and every screen renders money through one formatter.

## Read first
`src/utils/store.ts`, `src/app/(site)/cart/page.tsx`, `src/components/site/Price.tsx`,
`src/components/site/ProductCard.tsx`, `src/lib/money.ts` + `src/lib/order-lines.ts` (Phase 03),
the five other `formatMoney` definition sites (grep `formatMoney` in `src/`: register :43,
cart :32, site orders :28, admin orders :27, admin products :23, stats :41), 
`src/app/(site)/orders/page.tsx`, `src/app/(admin)/admin/orders/page.tsx`,
`src/app/(admin)/admin/products/page.tsx`, `src/app/(admin)/admin/stats/page.tsx`.

## Steps

1. **Store rework** (`store.ts`): remove persisted `totalItems`/`totalPrice` increments;
   expose derived selectors (`selectTotals`) computing from lines in cents
   (`quantity × unitPriceCents`, unit price set at add-time from product/option).
   `plusOne`/`minusOne`/`addToCart` merge by `itemKey`: quantity changes only — never
   derive unit price from `subtotal/quantity`, never mix old+new subtotals.
   Bump persist `version` + `migrate` that **recomputes** totals from lines on rehydrate
   (and drops lines that fail shape validation). Keep `name:"cart"`, `skipHydration:true`.
2. **Checkout payload:** send `{productId, options, quantity}` lines (ids-only contract
   from Phase 03); keep sending display fields only if the server validator accepts them
   (it must not trust them). The cart page total shown = selector total (cents→format).
3. **One formatter:** delete the 6 local `formatMoney` copies + inline `toFixed(2)` money
   sites (`Price.tsx:42,46,73`, `lib/products.ts:99,102`, `ProductForm.tsx:324`);
   import from `src/lib/money.ts` everywhere. Stats page adopts the same formatter
   (consistency over its current `Intl` divergence — verify Phase 06 expectations).
4. **Tender input parser** (POS + cash inputs are touched fully in Phase 07; here fix the
   shared pattern): a `parseTenderInput(string): cents | null` in `money.ts`
   (rejects `1.2.3`, `""`, `NaN`; one decimal separator) + unit tests. `Price.tsx`:
   clamp `selected` option index when `product` prop changes; remove `!` assertions by
   deriving the selected option safely.

## Acceptance criteria
- [ ] Corrupt/hand-edited persisted cart (wrong totals) rehydrates with recomputed totals;
      badge == sum of quantities, always.
- [ ] Price change in DB: existing cart line keeps its add-time price display, but checkout
      charges the server price (Phase 03) — page must not claim the stale total is final.
      (If UX wants revalidation-on-checkout instead, note in STATE.md — do not invent pricing UX.)
- [ ] `grep -rn "function formatMoney" src/` → exactly 1 (in `money.ts`).
      No `toFixed(2)` remains for money display in `src/` (verify by grep, list exemptions).
- [ ] `parseTenderInput` tests: `1.2.3→null`, `0.30→30`, `""→null`, `abc→null`, `10,5→null` (document comma decision).
- [ ] Gates green; store unit tests (add/merge/plus/minus/rehydrate-migrate) pass.

## Verification
Gates + `npm test`. Manual: add item → change DB price → checkout (observe server total);
plus/minus to zero; reload page mid-cart; open cart from a stale-version persisted state.

## Risks / rollback
Persist `version` bump is the only migration-risk: test rehydrate from a **v-current**
blob fixture captured before the change. Rollback = revert persist version + store commit.
