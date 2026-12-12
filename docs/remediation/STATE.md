# Remediation STATE — single source of truth for resumption

> **Rules.** Orchestrator only writes this file. Update it *after every commit*, before
> reporting done. A fresh chat reads this file first (see `00-MASTER-PLAN.md` §5).
> "Done" means: committed + gates green + acceptance criteria verified + reviewer signed off.

- **Branch:** `remediation` (cut from `Production` `802849f`; plan committed `0d7f313`).
- **Current phase:** Phase 09 done — Phase 10 next (final).
- **Last verified gates:** typecheck ✅ · lint ✅ clean · build ✅ · `npm test` ✅ 54/54 · served `/sw.js` carries per-deploy cache name + must-revalidate ✅ — after Phase 09.
- **Resume here:** Phase 10 (clean-install gates, criterion sweep, README, PR-ready).
- **⚠ Local Node:** this machine's Node is v20.10.0; Prisma 7 requires ≥20.19 (engines already declare 22.x; Vercel/CI use 22). **User should upgrade local Node to 22 LTS** — until then local `prisma generate`/dev-server DB calls will fail. Verification used a portable Node 22.14 in TEMP (not installed).
- **Preview deploy verification limit:** Vercel CLI token in this shell is invalid and `gh` is absent — preview builds triggered by pushing `remediation` cannot be polled from here; verify in the Vercel dashboard. Code gates above are the local evidence.
- **Deploy:** pushing `remediation` triggers a Vercel **Preview** deployment (dev version). Production (`Production` branch) is untouched until Phase 10/user gate. **Note:** preview shares the configured database env — never run migrations/`db push` against `.env` DB; Phase 05 uses `prisma migrate diff` SQL generation only. No Docker on this machine → no local shadow PG.

## Phase tracker

| Phase | File | Status | Commits | Reviewer sign-off |
|---|---|---|---|---|
| 01 Safety net (CI, tests harness, `.env.example`, reviewer agent) | `phases/01-safety-net.md` | ☑ done | `0d7f313` (plan), Phase 01 commit | self-reviewed by orchestrator (reviewer agent defined; first live use Phase 02) |
| 02 Auth & input hardening (C1 cron, C4 comments, C5 products, +health/CSV/upload/cash-race) | `phases/02-auth-and-input-hardening.md` | ☑ done | `607bc5a`, `738236c` (+cron log fix) | ✅ SIGN-OFF (explore reviewer; Lows: strict-reject vs "ignored" wording, malformed-JSON→500, close-race pre-existing, PNG sig prefix-only — all non-blocking) |
| 03 Money: server-side recompute (C2) | `phases/03-money-server-recompute.md` | ☑ done | `55a6d4a`, `5c40114` | ✅ reviewer caught Critical Decimal bug → fixed + regression tests (Decimal fixture, free-options block, PUT derivation) |
| 04 Cart & client money (H1, H2 client) | `phases/04-cart-and-money-client.md` | ☑ done | `9d05439`, `bb78539`, `b9a6295` | ✅ reviewer caught signed-formatMoney regression (cash shortage showed L.0.00) → fixed + tests; corrupt-v1 sanitize via custom merge |
| 05 DB baseline migration (C3) | `phases/05-db-baseline-migration.md` | ☑ done (deviation: squash-baseline, no shadow DB available) | schema + baseline commits | self-verified vs live introspection; **prod application is USER-GATED** — see `docs/db/PROD-MIGRATION-RUNBOOK.md` |
| 06 Stats performance (H3b) | `phases/06-stats-performance.md` | ☑ done (pragmatic deviations noted) | Phase 06 commits | parity-verified on live data; tz unification deferred (HN no-DST, documented in code); main scan capped at take=10000 (no truncation at current volume) |
| 07 POS decomposition (H3a) | `phases/07-pos-decomposition.md` | ☑ done | `f90d8a8`..`cac54aa` (8 commits) | ✅ reviewer: no Critical/High; Mediums fixed (lenient bill tender, FIFO alert cap). Manual till script still recommended at Phase 10 |
| 08 Deps & config (H4) | `phases/08-deps-and-config.md` | ☑ done | `4e4e3ba`, `553394f`, `9f538e4` | ✅ clean-install proven; audit 22→0 (zod override forces patched 4.6.7 into @vercel/blob chain); all 11 product imgs verified local paths before Cloudinary removal |
| 08b Major upgrades (approved 2026-12-12, scoped by evidence) | `phases/08b-major-upgrades.md` | ☑ done | `c29e5ab` (Next 16.5.1), `855c827`, `4a5d7a1` (Prisma 7.10.1) | ✅ fresh-DB migrate deploy proven; BOM bug found+fixed; audit residual: 3 high in CLI-only effect/@prisma/config chain (no patched 7.x; runtime client unaffected) — accepted, documented |
| 09 PWA service worker (H5) | `phases/09-pwa-service-worker.md` | ☑ done | Phase 09 commits | ✅ served-SW verified locally (versioned cache name, headers); browser update-prompt walkthrough still recommended at Phase 10 QA |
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

### 2026-12-12 — Phase 09 done (executed)
SW now generated at build (`scripts/generate-sw.mjs`: commit SHA/timestamp → cache
name; hooked into `npm run build`, `public/sw.js` gitignored, template committed).
No more silent skipWaiting: updated workers wait for the PwaRegister toast prompt
("Actualizar ahora" → SKIP_WAITING → reload on controllerchange); first-install
activates immediately. `/favorites`+`/feedback` added to PRIVATE_PATHS; precache is
per-URL best-effort; public navigations cached with `x-sw-cached-at` and only served
offline while <24h old (else /offline). Verified: generated + served /sw.js carries
the deploy version and must-revalidate headers.


### 2026-12-12 — Phase 08b done (executed)
Step A: next 16.4.6→16.5.1, gates green, audit stayed 0. Step B: Prisma 5.2→7.10.1 per
official v7 guide — `prisma-client` generator → `src/generated/prisma` (gitignored,
regenerated via postinstall/build), `prisma.config.ts` (direct URL for CLI), pg adapter
in connect.ts (pooled URL), all `@prisma/client` imports rewired, obsolete
serverExternalPackages/tracing removed. Blockers found+fixed: local Node 20.10 < Prisma 7
minimum 20.19 (verified under portable Node 22.14 in TEMP — **user: upgrade local Node
to 22**); client bundle pulled pg builtins via ProductCard→lib/products (moved
getProductPriceLabel to client-safe lib/product-price.ts); connect.ts import-time throw
broke tests (placeholder connection + loud log instead); **baseline SQL had a UTF-8 BOM
(PowerShell Out-File) that Postgres rejects** — rewritten BOM-free and proven with a real
temp-DB `migrate deploy` + status. Audit now 3 high (effect ReDoS via @prisma/config,
CLI-only, no patched 7.x — accepted risk, runtime unaffected). Live-DB delta under v7 CLI
identical to Phase 05 runbook.


### 2026-12-12 — Phase 08 done (executed)
Removed 10 unused deps (verified 0 imports + all 11 DB product imgs are local paths →
Cloudinary pattern safe to drop); FontAwesome CSS/config removed from layout (Lucide is
the icon lib); tooling (@types/*, eslint, typescript, postcss) → devDependencies,
@types/node 20→^22; deleted dead `tailwind.config.ts` (v4 CSS-first, no @config) and
`.npmrc` (`npm ci` clean without legacy-peer-deps after lockfile regen). `npm audit fix`
+ `overrides.zod=^4.6.7` (forces patched zod into @vercel/blob→oidc→cli-config chain):
**22 → 0 vulnerabilities**, verify with clean `npm ci` + full gates green.


### 2026-12-12 — Phase 07 done (delegated + orchestrator review)
Register decomposed (subagent, 6 sub-step commits) into `src/components/admin/pos/`
(13 files): usePosCart (cents tender/totals, unified subtotal=price×qty), 
useOnlineOrderAlerts (seen-set pruned via FIFO cap 200 — replaced payload-replacement
pruning that could false re-alert; sound pref now READ via useSyncExternalStore),
useRegisterData, usePosMutations, panels + 3 modals with dialog a11y (Escape/focus
return; no initial focus trap — minimal scope per plan). Page 288 lines. Orchestrator
fixes after review: display pricing moved to Prisma-free `lib/product-price.ts`
(client-safety), lenient bill-button tender parsing for partial input ("12."), dead
`loadItems` removed. Site orders page still uses slice(-6) inline (out of POS scope).


### 2026-12-12 — Phase 05 done (executed, squash deviation)
Live DB introspection (read-only `migrate diff`): live == pre-cleanup schema exactly;
post-cleanup delta = drop CashOrder/CashOrderItem + User.isCashier/password only
(saved to `docs/db/live-cleanup-delta.sql`). Schema cleaned; 2024 migrations archived to
`docs/db/migrations-archive/`; new from-empty baseline `20261212120000_baseline`
(regen-verified). **Nothing applied to any DB.** Prod application = user executes
`docs/db/PROD-MIGRATION-RUNBOOK.md` at deploy time (backup → delta → resolve --applied).
Preview deploys are safe meanwhile: client ignores extra tables/columns.


### 2026-12-12 — Phase 02 done (executed)
Zod direct dep (4.6.7) + `src/lib/schemas/` (comments/products/admin/shared+tests).
Cron fail-closed + timing-safe compare (⚠ user must set `CRON_SECRET` in Vercel env —
route returns 500 until then, by design). Comments: session-derived userEmail, strict
schema, GET scoped to own rows. Products: invisible → 404 for non-admins, strict
create/update schemas (price 0 allowed), P2025 → 404. Cash-session: Zod union +
advisory-lock transaction for open. Health minimized; CSV formula escaping; upload
magic-byte sniffing; feedback client no longer sends userEmail. Pushed to `remediation`
(preview deploy server-side; CLI token invalid locally so poll via dashboard).
**Outstanding user action:** set `CRON_SECRET` in Vercel (Production + Preview env).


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
