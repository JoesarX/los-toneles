# Phase 08 — Dependencies & config cleanup

- **Fixes:** H4 (non-major items). Major upgrades are the optional 08b spike — NOT here.
- **Depends on:** 01. **Parallel with:** 06, 07, 09 — **lockfile single-writer rule:**
  only one agent may touch `package.json`/`package-lock.json` at a time; orchestrator
  serializes all dependency-changing steps across parallel phases.
- **Agents:** `explore` verifies zero-usage claims (read-only); one `general` executes.
- **Est.:** M. **Commits:** removals → moves → audit fixes → config deletions.

## Goal
Prod tree contains only what's imported; `npm audit` clean of non-major-fixable items;
dead config deleted; no `legacy-peer-deps` crutch.

## Read first
`package.json`, `.npmrc`, `next.config.js`, `tailwind.config.ts`, `src/app/globals.css`,
`src/app/layout.tsx` (FontAwesome lines :8-9,15), `postcss.config.js`, `vercel.json`.

## Steps

1. **Verify-then-remove unused** (re-grep each at execution time; removal only on 0 imports):
   `next-cloudinary`, `@vercel/postgres`, `axios`, `react-countdown`, `react-icons`,
   `sweetalert2`, `dotenv`, `@fortawesome/free-solid-svg-icons`, `@fortawesome/react-fontawesome`,
   `@fortawesome/fontawesome-svg-core`. Same commit: delete FA CSS import + `config.autoAddCss`
   from `layout.tsx`; delete `res.cloudinary.com` remotePattern (`next.config.js:10-12`) —
   **check first** whether any product `img` URLs still point at Cloudinary (grep DB-facing
   code/fixtures; if live imgs use Cloudinary, STOP: that's a data migration, not this phase).
2. **Re-home tooling:** move `@types/node|react|react-dom`, `eslint`, `eslint-config-next`,
   `typescript` → `devDependencies`; bump `@types/node` to match `engines.node 22.x`
   (currently pinned `20.5.0`); move `postcss` next to `@tailwindcss/postcss` in devDeps.
   Keep `prisma` in deps (postinstall/build need it on Vercel) — document why in a comment? 
   package.json has no comments: note it in STATE.md instead.
3. **Delete dead config:** `tailwind.config.ts` (verify no `@config` directive exists and
   v4 `@theme` covers used utilities — build + visual smoke of `/` and `/menu`). Delete
   `.npmrc` `legacy-peer-deps=true` **after** step 1 removes the only peer-invalid package;
   prove `npm install` clean without it (fresh `node_modules` in CI is the real test).
4. **Audit fixes (non-major only):** `npm audit fix` for the transitive set
   (cross-spawn, form-data, braces, picomatch, etc.). Anything requiring a **major**
   (`@vercel/blob`, `@vercel/postgres` gone in step 1 anyway) → list in STATE.md for 08b,
   do not force. Re-run audit; target: 0 critical/high that have non-major fixes.

## Acceptance criteria
- [ ] `package.json` prod deps = only imported packages (each name greps ≥1 import in `src/`).
- [ ] Fresh `npm ci` succeeds with **no** `legacy-peer-deps`; lint/typecheck/build/test green.
- [ ] `npm audit`: remaining vulns enumerated in STATE.md, each either accepted-risk or
      assigned to 08b — none silently ignored.
- [ ] Site smoke (home/menu/product/cart pages render, images load) — esp. after FA CSS +
      tailwind config removal.
- [ ] No `src/` behavior change beyond `layout.tsx` FA removal.

## Verification
Gates in a *clean* install (`Remove-Item node_modules` → `npm ci`) at least once — the
current tree was built under `--legacy-peer-deps`, so this is the moment of truth.

## Risks / rollback
Lockfile churn is expected to be large — commit it alone. If clean-install exposes a
hidden peer dependency (next-auth v4 is the prime suspect), STOP and report: options are
keeping `.npmrc` (documented acceptance) or 08b — not silent workarounds.
**08b (separate phase file, user-approved 2026-12-12):** Next minor + Prisma 5.2→7.x only.
next-auth v5 deferred (beta-only as of registry check); `@vercel/blob` already latest.
