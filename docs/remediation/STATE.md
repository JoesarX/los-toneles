# Remediation STATE — single source of truth for resumption

> **Rules.** Orchestrator only writes this file. Update it *after every commit*, before
> reporting done. A fresh chat reads this file first (see `00-MASTER-PLAN.md` §5).
> "Done" means: committed + gates green + acceptance criteria verified + reviewer signed off.

- **Branch:** `remediation` (cut from `Production` `802849f`; plan committed `0d7f313`).
- **Current phase:** Phase 01 done — Phase 02 next.
- **Last verified gates:** typecheck ✅ · lint ✅ (1 pre-existing warning) · build ✅ · `npm test` ✅ 5/5 (vitest 4, `vitest.config.mts`) — on `remediation` after Phase 01.
- **Resume here:** Phase 02 step 0 (install zod, create `src/lib/schemas/`).
- **Deploy:** pushing `remediation` triggers a Vercel **Preview** deployment (dev version). Production (`Production` branch) is untouched until Phase 10/user gate. **Note:** preview shares the configured database env — never run migrations/`db push` against `.env` DB; Phase 05 uses `prisma migrate diff` SQL generation only. No Docker on this machine → no local shadow PG.

## Phase tracker

| Phase | File | Status | Commits | Reviewer sign-off |
|---|---|---|---|---|
| 01 Safety net (CI, tests harness, `.env.example`, reviewer agent) | `phases/01-safety-net.md` | ☑ done | `0d7f313` (plan), Phase 01 commit | self-reviewed by orchestrator (reviewer agent defined; first live use Phase 02) |
| 02 Auth & input hardening (C1 cron, C4 comments, C5 products, +health/CSV/upload/cash-race) | `phases/02-auth-and-input-hardening.md` | ☐ not started | — | — |
| 03 Money: server-side recompute (C2) | `phases/03-money-server-recompute.md` | ☐ not started | — | — |
| 04 Cart & client money (H1, H2 client) | `phases/04-cart-and-money-client.md` | ☐ not started | — | — |
| 05 DB baseline migration (C3) | `phases/05-db-baseline-migration.md` | ☐ not started | — | — |
| 06 Stats performance (H3b) | `phases/06-stats-performance.md` | ☐ not started | — | — |
| 07 POS decomposition (H3a) | `phases/07-pos-decomposition.md` | ☐ not started | — | — |
| 08 Deps & config (H4) | `phases/08-deps-and-config.md` | ☐ not started | — | — |
| 08b Major upgrades (approved 2026-12-12, scoped by evidence) | `phases/08b-major-upgrades.md` | ☐ not started | — | — |
| 09 PWA service worker (H5) | `phases/09-pwa-service-worker.md` | ☐ not started | — | — |
| 10 Verification & closeout | `phases/10-verification-and-closeout.md` | ☐ not started | — | — |

Status values: ☐ not started · ◐ in progress · ☐→☑ done (`☑`) · ⚠ blocked (say why, in notes).

## Decision log (append-only; defaults from the plan apply unless user overrides)

| Date | Decision | Default assumed in plan | User override? |
|---|---|---|---|
| 2026-12-12 | Are prices tax-inclusive (no ISV line item)? | **Yes** — document in money module; revisit only if ISV must be itemized | ✅ **User confirmed: tax-inclusive** |
| 2026-12-12 | `additionalPrice` = absolute variant price (current behavior) or base+additional? | **Absolute** (preserve behavior; only rename/alias) | ✅ **User confirmed: absolute ("I think it's better")** |
| 2026-12-12 | Validation library: zod vs hand-rolled guards? | **Hand-rolled**, matching existing style (no new dep) | ✅ **User chose Zod for ALL endpoints (past + new), 2026-12-12** — supersedes default; retrofit matrix in Phase 02 step 0 |
| 2026-12-12 | next-auth v5 / Prisma major upgrades in scope? | **No** — separate optional spike after Phase 08 | ✅ **User approved useful majors** (2026-12-12). Evidence-scoped in Phase 08b: Next 16.4.6→16.5.1 (minor — you *are* on current Next major), Prisma 5.2→7.10.1, `@vercel/blob` already latest (2.9.0), **next-auth v5 deferred — only `5.0.0-beta.32` exists; installed 4.24.15 is latest stable** |

## Session notes (≤1 paragraph each; newest first)

### 2026-12-12 — decision #3 locked: Zod everywhere
User chose Zod for all endpoints, existing routes retrofitted (not just new validation
sites). Phase 02 step 0 now introduces `zod` (direct dep) + `src/lib/schemas/` and carries
the per-route retrofit matrix assigning each route's schema to its owning phase
(02: comments/products/cash-session; 03: orders; 06: stats/export params). Auth route
(`[...nextauth]`) and cron header comparison stay framework/manual — Zod validates
bodies/query params, not auth headers.

### 2026-12-12 — decisions 1, 2, 4 locked; 08b added
User confirmed tax-inclusive pricing and absolute `additionalPrice`. On upgrades, npm
registry evidence (2026-12-12): `next` latest 16.5.1 (installed 16.4.6 — minor bump only;
Next 16 major already adopted in pt1), `prisma` latest stable 7.10.1 (installed 5.2.0),
`@vercel/blob` 2.9.0 = installed = latest, `next-auth` latest stable 4.24.15 = installed
(v5 exists only as `5.0.0-beta.32`). Phase 08b created with that scope. Decision #3
(zod vs hand-rolled) explained to user; choice pending at time of writing.


### 2026-12-12 — plan authored
Health check of `a833ce8..f6a1328` completed (typecheck/lint/build green; C1–C5, H1–H6
identified — see `00-MASTER-PLAN.md` §1). This plan + phase files written; no code changed.
`.env` key names verified (no secret values read): `CRON_SECRET` **absent** → C1 is live risk.

## Out-of-scope spotted (log, don't fix — see master plan §7)

- (none yet)
