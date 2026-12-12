# Phase 03 — Money core & server-side order recompute

- **Fixes:** C2, H2 (server half): price tampering, unvalidated order items/payment fields.
- **Depends on:** 01. **Parallel with:** 02, 05. **Blocks:** 04, 06, 07.
- **Agents:** one `general` implementer for the whole phase (single coherent money contract —
  do NOT split across parallel agents), reviewer gate per commit.
- **Est.:** M. **Commits:** money module → server recompute → tests, in that order.

## Goal
The server — never the client — decides what an order costs. One money representation,
one validator for order lines, used by POST and PUT.

## Read first (only these)
`src/app/api/orders/route.ts`, `src/app/api/orders/[id]/route.ts`, `src/lib/orders.ts`,
`src/lib/products.ts`, `prisma/schema.prisma` (Product/Orders), `src/types/types.ts`,
plus the current line shape produced by `src/utils/store.ts` and POS `register/page.tsx`
(read-only: understand `price`, `options`, `quantity`, `subtotal` fields as sent today).

## Decisions baked in (override only via STATE.md decision log)
- Prices assumed **tax-inclusive** (no ISV line). Add one comment + constant in the money
  module stating this, so a future tax change is a one-place edit.
- `additionalPrice` = **absolute variant price** (current behavior). The server resolves
  the unit price the same way `Price.tsx`/POS do today: base `price`, or the selected
  option's `additionalPrice` when a known option is chosen.
- Money unit inside the server: **integer cents** (`number`), converted to `Decimal`
  only at the Prisma boundary. No float totals anywhere in the new code.

## Steps

1. **`src/lib/money.ts`** — the single source of truth:
   `toCents(value: unknown): number | null` (finite, ≥0-safe rounding half-up),
   `fromCents(cents): string` (Prisma Decimal input), `formatMoney(centsOrNumber): string`
   (one canonical `L. 1,234.56` format — grouping, `NaN`-safe → `L. 0.00`),
   `priceForOption(product, optionRef)`. Unit tests for rounding edges
   (`0.1+0.2`, `10.005`, `"1.2.3"`, negatives, `NaN`, huge).
2. **`src/lib/schemas/orders.ts`** (Phase 02 step 0) + **`src/lib/order-lines.ts`** —
   validate + price lines: Zod `orderLineSchema` (`.strict()`: `productId`, `options?`,
   `quantity` int 1–999 — client-sent `price/subtotal` fields are *rejected/ignored*, pick
   one and document) + `createOrderSchema` for the POST body. Then resolve each line against DB
   (`prisma.product.findMany` by ids in one query), reject unknown/invisible product for
   online orders, `quantity` integer 1–999, option must match a stored option `name`
   (price from DB, not client), compute `lineTotalCents`, `subtotalCents` for the order.
   Output a normalized line array (store `price` as DB unit price, `subtotal` computed).
3. **POST `/api/orders`** — replace trust in `body.price/body.products/body.amountPaid/
   body.changeGiven` with step 2's result. Register (admin) orders: same recompute;
   `amountPaid` validated (finite ≥0, in cents), `changeGiven = amountPaid − total`
   computed server-side when `amountPaid` present (ignore client-sent change).
   `paymentMethod`: enum-allowlist (`cash` hard-coded for register stays); online keep
   existing default but type-check string. Empty `products` → `400`. Cap lines ≤100.
4. **PUT `/api/orders/[id]`** — same line validation/recompute when `products` present;
   `price` field from client ignored (recomputed or rejected — pick recompute, document).
   Nonexistent id → `404` instead of Prisma `500`.
5. **Tolerate old clients:** POS/cart still send client totals during this phase — server
   recomputes and proceeds (no hard reject on mismatch in this phase; Phase 04 makes
   clients send ids-only). Record mismatch occurrences server-side (`console.warn` with
   order source) so drift is visible before Phase 04 ships.

## Acceptance criteria
- [ ] POST with `price: 0.01` + premium items stores the DB-computed total.
- [ ] POST with a line `{quantity: -1}`, `{price: 0}`, unknown product id, or bogus
      option name → `400`, nothing persisted.
- [ ] Register order: client-sent `changeGiven` wrong → stored change = amountPaid − total;
      `amountPaid < total` on a completed register sale → `400`.
- [ ] PUT price tamper is likewise neutralized; PUT nonexistent id → `404`.
- [ ] `money.ts` + `order-lines.ts` unit tests green (rounding, tamper cases, option pricing).
- [ ] Gates green. No other route's response shape changes.

## Verification
Gates + `npm test`. Tamper script (seeded dev/shadow DB from Phase 05 setup or existing
dev DB): replay the acceptance cases with curl, paste results into STATE.md note.

## Risks / rollback
Main risk: line-shape mismatch between what POS/cart send and what step 2 accepts —
mitigate by reading the producers in "Read first" and keeping the *stored* line shape
backward-compatible (same JSON fields, server-computed values). Rollback per commit;
steps 3–4 revert independently of the (pure) money module.
