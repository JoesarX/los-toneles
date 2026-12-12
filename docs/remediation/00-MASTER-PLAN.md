# Remediation Master Plan — Critical & High findings (Nov 2026 AI health check)

> **Purpose.** Fix every Critical and High finding from the Nov 2026 health check of the
> 8 AI commits `a833ce8..f6a1328`, in an order that is safe to execute, pause, and resume
> in a brand-new OpenCode chat at any point.
>
> **How to use this file.** This is the *orchestration* doc: sequencing, agent roles,
> concurrency rules, gates, and the recovery protocol. The actual instructions for each
> unit of work live in `docs/remediation/phases/NN-…md`. Progress lives **only** in
> `docs/remediation/STATE.md`. If this doc and STATE.md disagree, STATE.md + `git log` win.

## 1. Finding inventory (what we are fixing)

### Critical

| ID | Finding | Evidence |
|---|---|---|
| C1 | Cron route fail-open when `CRON_SECRET` unset; secret absent from local `.env` | `src/app/api/cron/cancel-orders/route.ts:10-15` |
| C2 | Server trusts client order price/products — price tampering | `src/app/api/orders/route.ts:98-111,144-163`; `src/app/api/orders/[id]/route.ts:48-67` |
| C3 | Prisma migration drift: pt1 schema (CashSession table, Orders fields, User fields, index) has no migration; dead models `CashOrder/CashOrderItem`, `User.password/isCashier` (0 usages) | `prisma/schema.prisma:45-48,88-97,111-152`; only migration `20261115090000_pos_features` |
| C4 | Comments: POST mass-assignment (`data: body`, forgeable `userEmail`); GET leaks all comments+emails to any logged-in user (identical admin/non-admin branches) | `src/app/api/comments/route.ts:11-18,40-43` |
| C5 | `GET /api/products/[id]` leaks invisible products; product PUT/POST mass-assignment | `src/app/api/products/[id]/route.ts:7-24,44-48`; `src/app/api/products/admin/route.ts:51-54` |

### High

| ID | Finding | Evidence |
|---|---|---|
| H1 | Cart: persisted stale prices, incrementally-maintained drift-prone totals, `subtotal/quantity` unit price, old+new subtotal merge | `src/utils/store.ts:49-51,55-128`; `src/app/(site)/cart/page.tsx:133-138,285` |
| H2 | Money: float math, display-only rounding, `L. NaN` on malformed tender, 6 divergent `formatMoney` copies, no tax model, `additionalPrice` semantics confusion | `register/page.tsx:43,336-343,1149,1200`; `Price.tsx:15-18,42,46,73`; grep `ISV\|tax\|impuesto` = 0 |
| H3a | POS mega-file: 1,687 lines, 1 component, 18 `useState`, 3 inline modals, unbounded `seenOnlineOrders` Set, dead sound-preference write | `src/app/(admin)/admin/register/page.tsx` (whole file) |
| H3b | Stats: 836-line page + 746-line API, unbounded `findMany` + ~8 in-memory passes, 3 copies of range defs, dual timezone systems | `src/app/api/admin/stats/route.ts:344-362,590`; `src/types/stats.ts` |
| H4 | Deps/config: 10 unused packages, 3 icon libs (Lucide is the real one), tooling in `dependencies`, `next-cloudinary` peer-invalid masked by `legacy-peer-deps`, `npm audit` 22 vulns (2 crit/9 high), dead `tailwind.config.ts` under Tailwind v4, next-auth v4 + Prisma 5.2 on Next 16 | `package.json`; `.npmrc:1`; `src/app/globals.css:1` |
| H5 | PWA: static SW cache name `los-toneles-v1`, no update flow, indefinite navigation caching, `/favorites`+`/feedback` not private | `public/sw.js:1,69-93`; `src/components/PwaRegister.tsx` |
| H6 | No tests, no CI — every other fix lands unverified | 0 `*.test.*`, no `.github/workflows/` |

Cheap same-file Mediums are piggybacked where they touch the same lines (CSV injection in
export, `/api/health` disclosure, cash-session race, upload MIME trust). Everything else
Medium/Low from the health check is explicitly **out of scope** (see §7).

## 2. Orchestration model (how agents are used)

Confirmed against https://opencode.ai/docs/agents/ :

- The **primary (Build) agent is the orchestrator**. Only it fans out subagents.
  Built-ins: `explore` = read-only discovery; `general` = multi-step implementer
  (cannot launch subagents itself — no nesting; the orchestrator decomposes).
- Subagents run in **fresh child sessions, no inherited chat context**, in the background.
  Therefore every subagent brief is a self-contained prompt containing: the phase file path,
  the exact files to read first, allowed edit scope, acceptance criteria, verification
  commands. Template in §6.
- **One-writer-per-file rule.** Parallel subagents only when their edit file-sets are
  disjoint (matrix in §3). Anything touching the same file runs sequentially, integrated
  by the orchestrator.
- **Reviewer gate.** Phase 0 creates `.opencode/agents/reviewer.md` (read-only custom
  subagent). After each phase's implementer finishes, the orchestrator launches the
  reviewer on the phase diff (`git diff <phase-start-sha>..HEAD`) before marking STATE.md.
  Reviewer findings loop back to the implementer (same `task_id` resume) or a fresh brief.
- **Human gates** (orchestrator must stop and ask): production DB mutations, setting
  `CRON_SECRET` in Vercel, dependency *major* upgrades (next-auth v5, Prisma 6+, @vercel/blob
  major), pushing/merging to `Production`, and the two business decisions in §8 (tax,
  `additionalPrice` semantics) if the user wants them changed from the documented defaults.

## 3. Phase order, dependencies, parallelism

| # | Phase file | Fixes | Depends on | May run parallel with | Est. size |
|---|---|---|---|---|---|
| 01 | `phases/01-safety-net.md` | H6 (+ branch, `.env.example`, reviewer agent, CI) | — | — (first, always) | S |
| 02 | `phases/02-auth-and-input-hardening.md` | C1, C4, C5 (+health, CSV, upload, cash race) | 01 | 03, 05 (disjoint files) | M |
| 03 | `phases/03-money-server-recompute.md` | C2, H2 (server half) | 01 | 02 | M |
| 04 | `phases/04-cart-and-money-client.md` | H1, H2 (client half) | 03 | — | M |
| 05 | `phases/05-db-baseline-migration.md` | C3 | 01 (needs shadow DB) | 02, 03 | M |
| 06 | `phases/06-stats-performance.md` | H3b | 03 (stats sums prices) | 07, 08 | M |
| 07 | `phases/07-pos-decomposition.md` | H3a (+modal a11y) | 03, 04 (money/cart seams) | 06, 08 | L |
| 08 | `phases/08-deps-and-config.md` | H4 | 01 | 06, 07 (careful: lockfile) | M |
| 08b | `phases/08b-major-upgrades.md` | H4 residual (user-approved 2026-12-12) | 05, 08 | — (alone) | M |
| 09 | `phases/09-pwa-service-worker.md` | H5 | 01 | 06, 07, 08 | S |
| 10 | `phases/10-verification-and-closeout.md` | all (final gates + QA script) | 02–09 | — | S |

Rationale: 01 first because nothing else is safe without CI/tests; 02 early because it is
independent and closes the internet-facing hole; 03 before 04/06/07 because server-side
recompute defines the money contract the client and stats must match; 05 independent of
code fixes but needs the shadow-DB setup from 01.

**Global gates (must pass before any phase is marked done; defined once in Phase 01):**

```powershell
npm run typecheck   # tsc --noEmit
npm run lint        # eslint .
npm run build       # prisma generate && next build
```

Plus the phase-specific acceptance criteria in each phase file, plus a reviewer pass.

## 4. Branch & commit discipline (resumption depends on this)

- Work on branch **`remediation`** cut from `Production` (= `modernize` tree, `802849f`).
  Never commit fixes directly on `modernize`/`Production`/`master`.
- **One commit per numbered step-group** inside a phase file. Message convention:
  `fix(phase-03): recompute order totals server-side` — phase id first, so `git log`
  reconstructs plan progress even if STATE.md lags.
- A phase is done only when: its commits exist, its gates pass, its acceptance checklist
  is ticked in STATE.md, and the reviewer has signed off (note reviewer session id in STATE).
- `git status` clean + STATE.md current ⇒ the repo is safe to abandon and resume anywhere.

## 5. Recovery protocol (new chat / context overload)

The orchestrator (primary agent) in a fresh chat must, in this order:

1. Read `docs/remediation/STATE.md` **only** (not the whole plan, not the repo).
2. Run `git status` and `git log --oneline -15`. Reconcile: any commit not reflected in
   STATE.md gets verified (run gates) and back-filled into STATE.md before continuing.
3. Read the **current phase file** (named in STATE.md) plus any listed prerequisite notes.
   Respect its "read first" file list — do not broad-explore; use `explore` subagents for
   targeted questions, whose reports get summarized into STATE.md notes.
4. Run the gates; if red from a previous partial step, fix or `git stash` with a note in
   STATE.md — never silently discard.
5. Continue the phase's next unchecked step; after each step: commit → update STATE.md → report.
6. If context is nearly exhausted mid-phase: stop after the next commit, write a
   "resume here" note (exact step, sha, gate status, open questions) into STATE.md, and end.
   A compressed summary in chat is **not** a substitute — STATE.md is the memory.

Subagent briefs must never say "continue what you were doing"; they quote the phase step,
files, and criteria verbatim (§6 template). Subagent outputs are condensed by the
orchestrator into ≤1 paragraph STATE.md notes.

User kickoff prompt for any new chat:

```text
Read docs/remediation/STATE.md and docs/remediation/00-MASTER-PLAN.md §5, then continue
the current phase. Follow the one-writer rule and update STATE.md after every commit.
```

## 6. Subagent brief template (copy, fill brackets)

```text
ROLE: implementer | See docs/remediation/phases/[NN].md, step [N] — follow it exactly.
READ FIRST (only these): [file list from the phase file]. Do not explore beyond them;
if blocked, report instead of guessing.
EDIT SCOPE: [exact files]. Do not touch anything else — another agent owns [parallel scope].
DELIVERABLE: [step goal + acceptance criteria from the phase file].
VERIFY: run `npm run typecheck && npm run lint && npm run build` and [phase-specific tests].
COMMIT: [suggested message]. Do not push. Do not edit STATE.md (orchestrator owns it).
REPORT BACK: files changed, gate results, deviations from the phase file, open questions.
```

Reviewer brief: `Use the reviewer subagent on git diff <sha>..HEAD against phases/[NN].md
acceptance criteria. Read-only; findings by severity with file:line.`

## 7. Explicitly out of scope (tracked, not forgotten)

Health-check Mediums/Lows not tied to a Critical/High file: modal a11y beyond the POS
extraction in Phase 07, `console.log` cleanup, stale `netlify.toml`, stock README rewrite,
`public/temporary/` cleanup, `src/docker/docker-compose.yml` relocation, `.gitignore`
`.env.production` gap, 401-vs-403 semantics, stats chart a11y. Log any noticed instance in
STATE.md "Out-of-scope spotted" — do not fix drive-by (keeps diffs reviewable).

Phase 08b (user-approved 2026-12-12, after 05+08): evidence-scoped upgrades — Next minor
(16.4.6→16.5.1; major already adopted), Prisma 5.2→7.10.1. `@vercel/blob` already latest.
`next-auth` v5 **deferred**: only `5.0.0-beta.32` exists (installed 4.24.15 is latest stable).
