# Phase 08b — Major upgrades (user-approved 2026-12-12, evidence-scoped)

- **Fixes:** H4 residual (unsupported old Prisma; Next minor behind). User decision:
  "if there are any major updates that can be useful, sure lets upgrade" — registry
  evidence below scopes what "useful" actually means. Beta software does not qualify.
- **Depends on:** 08 (dead deps gone first) + 05 (working migration baseline to upgrade
  *from*). **Parallel with:** nothing (lockfile + schema sensitive). Runs alone.
- **Agents:** one `general` implementer per upgrade, sequential; reviewer + shadow-DB
  verification mandatory. **User gate before merge of each upgrade commit** is recommended
  (orchestrator asks) — these are the riskiest commits in the plan.
- **Est.:** M (Prisma) + XS (Next minor). **One upgrade per commit series; revert independently.**

## Registry evidence (checked 2026-12-12, re-check at execution time)

| Package | Installed | Latest stable | Verdict |
|---|---|---|---|
| `next` | ^16.4.6 | 16.5.1 | Minor bump only — **Next major already adopted** in pt1. Do it. |
| `prisma` / `@prisma/client` | 5.2.0 (2023) | 7.10.1 (8.x = RC only) | **2 majors behind.** Upgrade to latest stable 7.x. Do it, carefully. |
| `@vercel/blob` | ^2.9.0 | 2.9.0 | Already latest. Nothing to do (audit chain was transitive). |
| `next-auth` | 4.24.15 | 4.24.15 stable; v5 = `5.0.0-beta.32` only | **Defer.** Installed *is* latest stable. Adopting a beta for a till's auth is not "useful" yet. Revisit when v5 is stable; note in STATE.md. |
| `zod` | (transitive only) | 4.6.7 | Becomes a **direct** dependency in Phase 02 step 0 (user decision #3: Zod everywhere). Nothing to upgrade here — just don't let 08's audit pass remove it. |

## Step A — Next minor (^16.4.6 → latest 16.x)

1. Bump, `npm ci` clean (no legacy-peer-deps — Phase 08 already removed the crutch; if
   this bump reintroduces peer friction, STOP and report).
2. Gates + smoke: build route table unchanged (29 routes, same ƒ/○), admin login,
   order flow, POS render.

## Step B — Prisma 5.2 → 7.x (the real upgrade)

1. **Read the official Prisma 7 upgrade guide first** (webfetch; do not rely on memory —
   v6 changed the generator (`prisma-client` vs `prisma-client-js`), v7 moved datasource
   config to `prisma.config.ts` and requires a driver adapter for direct connections).
   Record the applicable breaking changes in STATE.md before touching anything.
2. Upgrade `prisma` + `@prisma/client` together to the same 7.x; add the required
   adapter package (e.g. `@prisma/adapter-pg`) as a direct dependency if the guide requires it.
3. Regenerate client; adapt `src/utils/connect.ts` to the v7 instantiation pattern
   (keep the same exported `prisma` singleton + env fallbacks).
4. Re-run Phase 05's proof: empty shadow DB `migrate deploy` → `migrate status` →
   smoke (product create, order create, cash-session open/close). Schema SQL must be
   byte-equivalent in effect — `db pull` diff before/after must be empty.
5. Known removals to grep for: deprecated client options, `binaryTargets` behavior changes,
   engine flags in `next.config.js` (`serverExternalPackages`/`outputFileTracingIncludes`
   from `88c2d8d`) — simplify only if the guide says they're obsolete now, in a separate commit.

## Acceptance criteria
- [ ] `npm ls next prisma @prisma/client` shows target versions; lockfile committed alone.
- [ ] Gates green from clean install; build route table unchanged.
- [ ] Shadow-DB migration proof passes identically to pre-upgrade (Phase 05 baseline).
- [ ] Auth untouched (v4 stays): login + admin gating smoke unchanged. (Explicit non-goal.)
- [ ] STATE.md updated: versions before/after, guide breaking-changes checklist, audit recount.

## Risks / rollback
Prisma major is the single riskiest change here — that's why it comes after the migration
baseline (Phase 05) exists to verify against. Rollback = revert the upgrade commits +
`prisma generate` with 5.2 (lockfile revert restores exactly). If Step B hits a blocker
(adapter/connection-pooling issue with Vercel Postgres URLs), STOP at the completed
Step A, document the blocker in STATE.md, and leave Prisma at 5.2 with eyes open —
do not improvise connection hacks.
