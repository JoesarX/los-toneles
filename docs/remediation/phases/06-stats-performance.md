# Phase 06 — Stats performance & correctness

- **Fixes:** H3b. **Depends on:** 03 (prices trustworthy). **Parallel with:** 07, 08, 09.
- **Agents:** one `general` implementer (page+API as one contract); reviewer gates.
- **Est.:** M. **Commits:** API aggregation → page/range unification → tests.

## Goal
Stats computed in the database (bounded), one definition of ranges/timezone/status meta,
response shape consumed by the page unchanged in spirit.

## Read first
`src/app/api/admin/stats/route.ts` (746 lines), `src/app/(admin)/admin/stats/page.tsx` (836),
`src/types/stats.ts`, `src/lib/orders.ts` (`orderStatusMeta`), `src/lib/money.ts` (Phase 03).

## Steps

1. **Bound the queries.** Replace unbounded `findMany` (:344-362) + ~8 JS passes with:
   `aggregate._sum` for revenue/counts per bucket source, `groupBy(status)`,
   `groupBy(paymentMethod)`, `groupBy(source)`; hourly/weekday/timeline bucketing either
   via `groupBy` on truncated timestamps (Postgres `date_trunc` via `$queryRaw` with
   **parameterized** values only — no string interpolation, reviewer checks) or, if that
   gets hairy, a `take`-capped fetch (explicit cap, e.g. 10k orders, with `truncated`
   flag in response). Previous-period revenue MUST become `_sum`, not fetch-all (:671-676).
   Customer/product leaderboards: `groupBy` + `take: 20`, items still aggregated from the
   products JSON only for the top-N orders slice — document the cost honestly.
2. **Kill the spread risk:** remove `Math.min(...unbounded)` (:590-595) — fold into the
   aggregation or a reducer loop.
3. **One range definition:** `STATS_RANGES` + labels live in `src/types/stats.ts` only;
   server and page import them. Query params parsed via Zod (`src/lib/schemas/admin.ts`,
   Phase 02 matrix): `range` enum from `STATS_RANGES`, custom dates refined
   (`from<to`, span ≤366 days → `400` beyond);
   validate `from < to` in export-style parser shared by stats/export if trivial.
   Align `day` semantics: rolling-24h vs calendar-day — pick calendar-day in
   `America/Tegucigalpa`, document, fix the "Últimos 7 días" label mismatch (:217).
4. **One timezone:** drop the manual `HN_OFFSET_MS` shift system (:87-106) **or** the
   `Intl` system — keep `Intl.DateTimeFormat(timeZone:"America/Tegucigalpa")` everywhere
   and derive bucket keys from it server-side; send structured bucket parts
   (`{key,label}`) so the client stops string-splitting labels (`compactTimelineLabel`).
   Client custom-date inputs: interpret as HN date (append zone explicitly), not browser-local.
5. **Polling:** page polls 60s — keep, but add `staleTime`/no-overlap guard so a slow
   response can't stack (check current TanStack config first; only fix if absent).

## Acceptance criteria
- [ ] No `findMany` without `take` remains in stats route (grep-verifiable); revenue via `_sum`.
- [ ] Range defs exist once; adding a range = one file edit (demonstrate by inspection).
- [ ] Custom range > cap → `400`; `from>=to` → `400`. Year 0001–9999 attack now harmless.
- [ ] Numbers unchanged vs pre-phase baseline on the same fixture dataset (capture a
      stats JSON snapshot BEFORE, diff AFTER — attach both to STATE.md note; totals must match
      to the cent, this is where Phase 03's trustworthy prices pay off).
- [ ] Gates green + unit tests for bucket/label helpers pass.

## Verification
Gates + tests. Fixture check: seed shadow DB with known orders (or snapshot prod-readonly
stats response for ranges `today/week/month/year/all` before step 1), compare after.

## Risks / rollback
`$queryRaw` is the injection-sensitive part — parameterized only, reviewer mandatory.
Keep the API response type (`src/types/stats.ts`) stable; if a field must change, page +
type change in the same commit. Rollback per commit; aggregation revert is safe (read-only).
