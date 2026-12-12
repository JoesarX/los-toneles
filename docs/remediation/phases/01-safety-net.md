# Phase 01 — Safety net (branch, CI, test harness, reviewer agent)

- **Fixes:** H6 (no tests/CI). No behavior change.
- **Depends on:** nothing. **Run first, alone.** May not parallelize.
- **Agents:** orchestrator does step 1; `general` implementer for steps 2–4 (disjoint files, may fan out two briefs); `reviewer` (created here) gates the phase.
- **Est.:** S. **Commit per step.**

## Goal
Every subsequent phase lands behind automated gates, on an isolated branch, with a
read-only reviewer subagent available for diff sign-off.

## Read first
`package.json`, `.gitignore`, `eslint.config.mjs`, `tsconfig.json`, `.env` **key names only**
(never print values), `src/docker/docker-compose.yml`.

## Steps

1. **Branch.** From `Production`: `git checkout -b remediation`. Do not touch
   `modernize`. Commit this plan (if not already) as the base commit.
2. **CI** (`.github/workflows/ci.yml`): on push/PR to `remediation`+`Production` —
   `npm ci`, `npm run typecheck`, `npm run lint`, `npm run build`. Build needs env:
   provide **dummy placeholder values** for `POSTGRES_PRISMA_URL`, `POSTGRES_URL_NON_POOLING`,
   `NEXTAUTH_SECRET` in CI only (build currently passes without a live DB; if pages start
   requiring one at build time, note it in STATE.md — do not weaken the gate silently).
3. **Test harness.** Add a unit-test runner as **devDependency** (Vitest recommended —
   works with TS/ESM out of the box; if the implementer finds friction, STOP and report
   rather than shopping runners). Add `"test": "vitest run"` script. One smoke test:
   `src/lib/business-hours.test.ts` existing behavior (`isWithinBusinessHours`) — proves
   harness + `@/` alias resolution. No component/e2e tests in this phase.
4. **`.env.example`** listing every required key (names only, no values):
   `POSTGRES_URL, POSTGRES_PRISMA_URL, POSTGRES_URL_NO_SSL, POSTGRES_URL_NON_POOLING,
   POSTGRES_USER, POSTGRES_HOST, POSTGRES_PASSWORD, POSTGRES_DATABASE, BLOB_READ_WRITE_TOKEN,
   NEXTAUTH_SECRET, GOOGLE_ID, GOOGLE_SECRET, NEXT_PUBLIC_API_URL,
   NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME` (marked legacy — removal lands in Phase 08),
   and **`CRON_SECRET` (required, no default)**. Fix `.gitignore` so `.env.example` is tracked.
5. **Reviewer agent** `.opencode/agents/reviewer.md` (`mode: subagent`, edit+shell denied),
   body: *"Review the given git diff against the named phase file's acceptance criteria.
   Findings by severity with file:line. Read-only; never edit."* Verify OpenCode lists it.

## Acceptance criteria
- [ ] Branch `remediation` exists; `modernize`/`Production` untouched by fixes.
- [ ] CI workflow present and green on CI (or, if no remote push permitted, workflow file
      validated locally + noted in STATE.md as "CI unproven until first push").
- [ ] `npm test` runs the smoke test green locally.
- [ ] `.env.example` complete incl. `CRON_SECRET`; `git check-ignore .env.example` = not ignored.
- [ ] `reviewer` subagent invocable by the orchestrator.
- [ ] Gates: typecheck + lint + build green (unchanged from baseline).

## Verification
```powershell
npm run typecheck; npm run lint; npm run build; npm test
git status --short   # expect only this phase's files
```

## Risks / rollback
Vitest alias/playwright creep is the main trap — scope is unit-only. Rollback = drop branch;
nothing merged yet. **Shadow DB note for Phase 05:** record here how to spin the local
Postgres (`src/docker/docker-compose.yml`, dummy creds) for migration testing.
