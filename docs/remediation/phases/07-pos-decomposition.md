# Phase 07 — POS register decomposition

- **Fixes:** H3a (+ modal a11y piggyback). Behavior-preserving refactor — no UX redesign.
- **Depends on:** 03, 04. **Parallel with:** 06, 08, 09 (only this phase touches register).
- **Agents:** one `general` implementer **per sub-step**, sequential (same files);
  `explore` pre-pass to map the file's internal seams (read-only brief, report only).
- **Est.:** L — largest phase; sub-steps are independently committable/rollbackable.

## Goal
`register/page.tsx`: 1,687 lines / 1 component / 18 `useState` → page component that
composes small hooks + components in `src/app/(admin)/admin/register/…` sibling files
(or `src/components/admin/pos/` — implementer picks one location, states it in STATE.md).
Same screens, same flows, same API calls (now on the Phase 03/04 money contract).

## Read first
Whole `register/page.tsx` in chunks (this is the one file you may read fully),
`src/lib/money.ts`, `src/lib/orders.ts`, `src/lib/products.ts`,
`src/app/api/admin/cash-session/route.ts` (for `CashSummary` type — import, don't copy),
`src/app/(site)/cart/page.tsx` (reference for row-specific aria labels, :266/:277).

## Sub-steps (commit each; gates+reviewer after each)

1. **Pure extractions (no behavior change):** move helpers out — tender parser use
   (`parseTenderInput`, Phase 04), `lineKey`→reuse store's `itemKey`, `productPrice`→
   `lib/products.ts`, `statusLabel`→`lib/orders.ts` `orderStatusMeta`,
   `CashSessionSummary` type→shared (server type source). Delete local `formatMoney`
   (→ `lib/money.ts`, Phase 04 already did the sweep — verify none remain here).
2. **`useOnlineOrderAlerts` hook:** the toast/audio/`seenOnlineOrders` effect (:297-334)
   extracted; **prune the Set** (drop ids no longer pending/ready each cycle); fix the
   write-only sound preference — either read `tonel-pos-sound` on init or delete the write.
   Unmemoized filters (:329-340) become `useMemo` inside the hook/selector.
3. **Cart/tender hook `usePosCart`:** cart state, add/changeQuantity (now quantity-only
   per Phase 04 semantics — **no `subtotal` snap**: line subtotal always `unit×qty` in
   cents), cashGiven/billCounts → single `tenderCents` state, `total/change/cashValid`
   derived in cents (exact-cash must validate).
4. **Components:** `CatalogPanel` (search/categories/grid), `TenderPanel`
   (bill buttons + cash input, row `aria-label`s include product name),
   `CashSessionModal`, `OrderHistoryModal`, `OptionPickerModal` — moved JSX, props-in.
   Modal a11y piggyback: `role="dialog" aria-modal="true" aria-labelledby`, Escape closes,
   focus returns to invoker on close (minimal: store previously-focused element).
5. **Mutations unify:** hand-rolled `fetch` in `updateHistoryStatus`/`saveCash`
   (:534/:573) → `useMutation` like `submitOrder`, with the existing toast error copy kept.
6. **Page assembly:** `AdminRegisterPage` becomes composition + wiring only (target ≤250 lines).
   Constants (`HONDURAS_BILLS`, poll intervals, limits) → named module constants at top of
   their owning file, not buried mid-component.

## Acceptance criteria
- [ ] `register/page.tsx` ≤ ~300 lines; no file in the extraction exceeds ~450 lines.
- [ ] Manual POS script passes end-to-end (shadow/dev DB): add items + options → tender
      exact cash (incl. `0.10+0.20` case) → sale → history edit qty → cancel → cash open/close
      summary matches orders → incoming online order toast+sound fires once → sound toggle persists.
- [ ] Order-ref format consistent (`slice(-5)` vs site's `-6` — pick one `orderRef()` in
      `lib/orders.ts`, use everywhere touched; note the change in STATE.md).
- [ ] Gates green after **each** sub-step; reviewer sign-off per sub-step recorded.
- [ ] No API payload shape changes vs Phase 03/04 contract (diff the request bodies).

## Verification
Gates + `npm test` after each sub-step; full manual script at the end (orchestrator or user
runs the cash-count portion — it's a physical-workflow sanity check).

## Risks / rollback
Refactor risk is behavioral drift in a live till workflow: sub-step commits + manual script
are the mitigation; **never** batch sub-steps into one mega-commit. Rollback = revert to
last green sub-step sha (recorded in STATE.md each time).
