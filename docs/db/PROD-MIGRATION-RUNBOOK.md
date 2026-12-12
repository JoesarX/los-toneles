# Production migration runbook — Phase 05 baseline (USER-GATED)

> Do **not** run this from an AI session. A human runs it (or explicitly directs it)
> at deploy time. Nothing here has been applied to any database yet.

## Context (verified 2026-12-12, read-only introspection)

- Live DB schema **exactly matched** the pre-cleanup `prisma/schema.prisma`
  (`migrate diff` live→schema was empty) — production had been `db push`-ed.
- The cleanup delta (`docs/db/live-cleanup-delta.sql`) is the complete difference
  between the live DB and the cleaned schema: drops `CashOrder`/`CashOrderItem`
  tables and `User.isCashier`/`User.password` columns. No code references them
  (grep-verified); auth is Google OAuth only.
- `prisma/migrations/` now contains a single from-empty baseline
  (`20261212120000_baseline`). Old migrations are archived in
  `docs/db/migrations-archive/` (also in git history).

## Steps (in order)

1. **Backup** the production database (Neon/Vercel Postgres snapshot or `pg_dump`).
2. Apply `docs/db/live-cleanup-delta.sql` to production.
3. Verify convergence (read-only):
   `npx prisma migrate diff --from-schema-datasource prisma/schema.prisma --to-schema-datamodel prisma/schema.prisma --script`
   → expect `-- This is an empty migration.`
4. Reset migration history records (the baseline describes the now-current schema):
   ```sql
   DELETE FROM "_prisma_migrations";
   ```
5. Mark the baseline applied:
   `npx prisma migrate resolve --applied 20261212120000_baseline`
6. Verify: `npx prisma migrate status` → "Database schema is up to date".
7. Deploy the merged `remediation` code; smoke: home, login, one order, POS open/close.

## Rollback

Restore the backup from step 1 (schema-only change; code rollback alone is NOT
sufficient after step 2). If step 2 was not yet applied, rollback is just not deploying.

## Fresh environments (preview/staging/new DB)

`npx prisma migrate deploy` on an empty DB creates the full current schema
from the baseline. Verified by regeneration (`migrate diff --from-empty` is
byte-identical to the committed baseline). Local shadow-DB execution was not
possible on the dev machine (no Docker/Postgres); do one `migrate deploy`
smoke on the first fresh preview DB and note the result in STATE.md.
