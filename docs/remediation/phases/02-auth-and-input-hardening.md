# Phase 02 — Auth & input hardening (cron, comments, products, + piggybacks)

- **Fixes:** C1, C4, C5. Piggybacks (same files, cheap): health disclosure, CSV injection,
  cash-session race, upload MIME trust.
- **Depends on:** 01. **Parallel with:** 03, 05 (disjoint files — verify before fanning out).
- **Agents:** one `general` implementer per step-group; reviewer gates each commit group.
- **Est.:** M. **Commits:** one per step below.

## Goal
No fail-open auth, no mass-assignment on any write route, no invisible-product leak,
admin-client data scoped correctly — with zero behavior change for legitimate clients.

## Read first
`src/app/api/cron/cancel-orders/route.ts`, `src/app/api/comments/route.ts`,
`src/app/api/products/[id]/route.ts`, `src/app/api/products/admin/route.ts`,
`src/app/api/health/route.ts`, `src/app/api/admin/export/route.ts`,
`src/app/api/admin/cash-session/route.ts`, `src/app/api/upload/route.ts`,
`src/utils/auth.ts`, `prisma/schema.prisma` (Comment/Product models).

## Steps

0. **Zod foundation + retrofit matrix** *(user decision 2026-12-12: Zod for all endpoints,
   past and new — supersedes the hand-rolled default)*. Add `zod` as a **direct**
   dependency (latest stable at execution time; currently 4.6.7). Create
   `src/lib/schemas/` — one module per resource (`orders.ts`, `comments.ts`,
   `products.ts`, `admin.ts`), each exporting request schemas with `.strict()` objects
   (unknown fields rejected) and inferred TS types (`z.infer`) replacing ad-hoc interfaces.
   Every handler parses through a schema: `safeParse(body)` / `safeParse(searchParams)`
   → `400 {message, issues}` on failure, cleaned `data` downstream. Retrofit matrix —
   each route's schema lands in its owning phase; after Phase 06, **no handler may call
   `req.json()` or read `searchParams` without a schema** (reviewer greps for this):

   | Route | Schema lands in | Notes |
   |---|---|---|
   | `POST /api/comments`, `GET /api/comments` | 02 step 2 | ratings/lengths/userEmail stripping |
   | `POST/PUT /api/products`, `GET` params | 02 step 3 | allowlist via `.strict()` |
   | `POST /api/admin/cash-session` | 02 step 4c | `action` enum, money ≥0 |
   | `POST/PUT /api/orders`, `GET /api/orders` params | 03 steps 2–4 | line schema + status/source/limit params |
   | `GET /api/admin/stats`, `GET /api/admin/export` params | 06 step 3 | range enum, date bounds |
   | `POST /api/upload` | 02 step 4d | multipart — schema covers fields only; magic-byte check stays manual |
   | cron, health, `[...nextauth]` | — | **exempt**: auth header/framework-owned; no body to validate |

1. **C1 — cron fail-closed.** `api/cron/cancel-orders/route.ts:10-15`: if `CRON_SECRET`
   unset → `500 {message:"Cron not configured."}` (fail closed, log server-side);
   else constant-time compare (`crypto.timingSafeEqual` on equal-length buffers, length
   check first). Keep `GET` (Vercel cron uses GET) — note the tradeoff in a code comment.
   Orchestrator's human gate: user must set `CRON_SECRET` in Vercel env (agent cannot).
2. **C4 — comments.** POST: Zod schema (step 0) allowing only
   `{title, comment, ratingWeb, ratingFood}` (`.strict()`); `userEmail` **always** from session
   (schema excludes it — a forged one fails strict parse); ratings integers 1–5; strings
   trimmed, non-empty, length-capped (title ≤120, comment ≤1000 — pick, document, test).
   Invalid → `400` with issues, never Prisma `500`. GET: non-admins get **only their own** comments
   (fix the identical branches at `:11-18`); admins get all. Keep response shape identical.
3. **C5 — products.** `GET /api/products/[id]`: add `isVisible:true` for non-admins;
   admins (session) may fetch invisible. Missing/invisible-for-caller → `404` (replace
   `200 null`). PUT `[id]` + POST `products/admin`: allowlist fields
   (`title, desc, img, price, isFeatured, isVisible, isSoldOut, options, catSlug`);
   validate `price` finite ≥0, `options` shape if present; unknown/garbage types → `400`.
4. **Piggybacks.** (a) `api/health`: drop `node` version + per-var env booleans from the
   unauthenticated response (keep `ok` + db reachability). (b) `api/admin/export`:
   `escapeCell` prefixes `'` when cell starts with `= + - @ \t \r` (query-param Zod schema
   lands in Phase 06 step 3 — date parsing here stays manual until then, note it).
   (c) cash-session: wrap open in a transaction re-checking no active session (or partial
   unique index — if index chosen, it belongs to Phase 05's migration; coordinate, note in STATE.md).
   (d) upload: keep admin gate; sniff magic bytes for the allowed image types instead of
   trusting `file.type` (small allowlist: jpeg/png/webp signatures), reject mismatch `400`.

## Acceptance criteria
- [ ] With `CRON_SECRET` unset: cron route returns `500`, cancels **nothing**.
      With it set: wrong/absent bearer `401`; correct bearer `200` + count.
- [ ] Comments POST as user A with forged `userEmail=B` stores A; rating 7 → `400`;
      extra unknown fields ignored. GET as non-admin returns only own comments.
- [ ] Anonymous GET of an invisible product → `404`; admin GET → `200`.
      Product POST `{price:-5}` or `{isAdmin:true}`-style junk field → `400`/ignored safely.
- [ ] Health response contains no env names/versions. Exported CSV cell `=cmd` is escaped.
- [ ] Two concurrent cash-session opens (if piggyback c lands) → exactly one `201`, one `409`.
- [ ] Gates green; new unit tests for the validators (`rating`, allowlist pickers) pass.
- [ ] `zod` is a direct dependency; comments/products/cash-session handlers parse via
      `src/lib/schemas/*` with `.strict()` (grep: no `data: body` / `data: { ...body }` remains).

## Verification
Gates + `npm test`. Manual curl matrix (record in STATE.md session note):
cron × {no secret env, wrong bearer, right bearer}; comments × {anon, user, admin};
product × {anon-invisible, admin-invisible, anon-visible}.

## Risks / rollback
GET comments scoping changes what the admin feedback page receives — admin path must stay
all-comments (verify page `src/app/(admin)/admin/feedback/page.tsx` still works).
Each step is its own commit → revert individually. **Out of scope:** auth-provider changes,
401-vs-403 normalization.
