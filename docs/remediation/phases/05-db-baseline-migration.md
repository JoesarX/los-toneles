# Phase 05 — DB baseline migration & dead-schema removal

- **Fixes:** C3.
- **Depends on:** 01 (shadow Postgres via `src/docker/docker-compose.yml`).
  **Parallel with:** 02, 03 (coordination point: cash-session unique index option in 02 step 4c).
- **Agents:** one `general` implementer drafts; **orchestrator + user gate before any
  production-adjacent step**. Reviewer must be an `explore`-style read before applying.
- **Est.:** M (mostly verification care). **Commits:** schema edits separate from generated migration.

## Goal
`prisma migrate deploy` on an empty DB produces exactly today's intended schema —
reproducibly — and dead models are gone from schema and (if they exist) the database.

## Read first
`prisma/schema.prisma`, `prisma/migrations/**` (all four), `src/docker/docker-compose.yml`,
`src/app/api/admin/cash-session/route.ts`, grep `cashOrder|CashOrderItem|isCashier|\.password`
in `src/` (expected: 0 code usages — re-verify at execution time).

## Steps

1. **Introspect reality (read-only).** Against each target DB the user authorizes
   (dev first; production **only with explicit user approval + backup reminder**):
   `npx prisma db pull --print` diffed against `schema.prisma`. Record which of these
   actually exist in prod: `CashOrder`, `CashOrderItem` tables, `User.password/isCashier`,
   `CashSession` table, `Orders` extra columns/index. Output → STATE.md note.
2. **Schema cleanup (one commit):** remove `CashOrder` + `CashOrderItem` models and their
   relations (`Product.CashOrderItem`, `User.CashOrder`), `User.password`, `User.isCashier`
   — **only if step 1/grep confirm zero usage**. If anything uses them, STOP, report.
3. **Baseline migration (DEVIATION, executed 2026-12-12):** no Docker/shadow Postgres on
   the dev machine, so instead of `migrate dev` delta generation the history was
   **squashed**: old migrations archived to `docs/db/migrations-archive/`, single
   from-empty baseline generated with `migrate diff --from-empty` (regeneration-verified
   byte-identical), live→cleaned delta captured read-only in
   `docs/db/live-cleanup-delta.sql`, prod procedure in `docs/db/PROD-MIGRATION-RUNBOOK.md`.
   Live DB introspection proved live == pre-cleanup schema exactly, so the runbook's
   "verify empty diff → reset `_prisma_migrations` → resolve --applied" path is sound.
   Original step 3 text (delta migration via shadow DB) retained below for reference:
   `npx prisma migrate dev --name baseline_delta_from_pt1` against the shadow DB seeded
   from the old migrations. Prefer Prisma-generated SQL over hand-written (the
   `20261115090000` hand-SQL is the smell being fixed). Include the `Orders.@@index` and,
   if Phase 02 chose it, the partial-unique active-cash-session index.
4. **Verify on empty DB:** fresh shadow Postgres → `prisma migrate deploy` →
   `npx prisma migrate status` clean → `npx prisma validate` → boot app against it,
   run Phase 02/03 acceptance smoke (create product, place order, open cash session).
5. **Deploy runbook** (in STATE.md, not executed by agent): backup → `migrate deploy` →
   rollback = restore backup (schema-only change; code rollback alone is NOT sufficient
   once columns/models drop — say so explicitly). Dropping dead tables: separate,
   explicitly-approved step with `DROP TABLE IF EXISTS` reviewed by user first.

## Acceptance criteria
- [ ] Empty-DB `migrate deploy` succeeds; resulting schema == `schema.prisma` (db-pull diff empty).
- [ ] `migrate status`: no pending/unapplied migrations on shadow and (after user-run deploy) prod.
- [ ] App smoke on shadow DB: login session read, order create, cash-session open/close all work.
- [ ] Dead models/fields absent from schema; grep confirms no references.
- [ ] No existing migration file modified (git diff shows only the new migration dir + schema).

## Verification
Commands above, run by the implementer on shadow DB; results pasted to STATE.md.
Gates (typecheck/lint/build/test) green after `prisma generate`.

## Risks / rollback
Highest-risk phase despite small diffs: touching production schema is a **user gate**,
always. Shadow-DB-first, backup-first. If prod introspection (step 1) contradicts the
plan's assumptions, pause the phase and re-plan — do not improvise DDL.
