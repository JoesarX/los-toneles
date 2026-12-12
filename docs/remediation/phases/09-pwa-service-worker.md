# Phase 09 — PWA service worker versioning & privacy

- **Fixes:** H5. **Depends on:** 01. **Parallel with:** 06, 07, 08 (build-hash touchpoint
  with 08's `next.config.js` — sequence config edits, don't parallelize that file).
- **Agents:** one `general` implementer; reviewer checks the private-paths list carefully.
- **Est.:** S.

## Goal
Installed PWAs actually receive updates; navigations can't serve indefinitely stale or
personalized content offline.

## Read first
`public/sw.js` (117 lines), `src/components/PwaRegister.tsx`, `src/app/manifest.ts`,
`src/app/layout.tsx` (registration mount point), `next.config.js` (for build-id source).

## Steps

1. **Build-derived cache version:** replace hardcoded `los-toneles-v1` (`sw.js:1`) with a
   version injected at build time. Preferred mechanism (in order): Next build id via
   `next.config.js` env → SW served with the value templated (small route handler or
   `public/sw.js`→generated asset), or simplest robust fallback: derive from
   `process.env.VERCEL_GIT_COMMIT_SHA`/build date string. Implementer states the chosen
   mechanism in STATE.md; key requirement: **every deploy changes the cache name** and the
   old cache is deleted in `activate`.
2. **Update flow:** `PwaRegister` — `registration.update()` on mount + hourly,
   `updatefound` → new SW `installed` → if a controller exists, prompt via the existing
   toast system ("Nueva versión disponible" — reload) instead of silent `skipWaiting`
   takeover (`sw.js:33,48` keep `skipWaiting`+`clients.claim` ONLY after user confirms,
   or drop them and let activation follow the prompt). No prompt-blocking UX.
3. **Privacy set:** add `/favorites` and `/feedback` to `PRIVATE_PATHS` (`sw.js:3`);
   audit route list against `src/app/**` page routes — every auth-personalized or
   user-generated-data page must be network-only. Keep the existing good rules
   (non-GET bypass, cross-origin bypass, RSC/prefetch bypass, API never cached).
4. **Navigation caching bound:** cached public navigations get a freshness rule —
   network-first already; add timestamped entries and treat >24h entries as miss when
   offline (serve `/offline` rather than ancient menu/prices). Match precache list in
   `sw.js:4-10` vs `manifest.ts:20-34` icons — single source if trivially possible
   (generate one from the other), else an init-time console dev check; document choice.
5. **Precache resilience:** `cache.addAll` failures must not kill install — add each URL
   catching individually and log failures (install succeeds with what it got).

## Acceptance criteria
- [ ] Two consecutive builds produce different SW cache names; deploy N's `activate` purges N−1.
- [ ] With an old SW controlling, new deploy → user-visible reload prompt; accepting it
      activates the new SW (manual DevTools/Application-panel verification, noted in STATE.md).
- [ ] Offline after visiting `/favorites` as a user → favorites **not** served from cache.
- [ ] Offline with >24h-old cached `/menu` → `/offline` page, not stale prices.
- [ ] Gates green; `/manifest.webmanifest` + icons still validate (Lighthouse PWA smoke optional).

## Verification
Gates + `npm run build && npm start`, DevTools SW panel walkthrough (register → offline →
update prompt). Record browser steps/results in STATE.md — SW behavior can't be unit-tested here.

## Risks / rollback
SW mistakes strand users on broken caches: keep changes minimal and reversible (reverting
the SW file + bumping version is the rollback — note it). Never cache `/api/**` under any step.
