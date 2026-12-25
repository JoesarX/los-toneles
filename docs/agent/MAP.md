# Agent map - los-toneles
Updated: 2026-12-24. Keep this current; future sessions should trust it over rediscovery.

## Stack
Next.js 16.5 / React 19 / TypeScript / Tailwind 4 / Prisma 7 (pg adapter) / NextAuth 4 / TanStack Query / Zustand / Zod 4 / Vitest. Node 22.x required locally.

## Branches and deploys
| Branch | Notes |
|---|---|
| remediation | Active branch (Dec 2026): keepalive crons, contrast/UI remediation. |
| master | Mainline. |

Vercel deploys; daily health DB keepalive via Vercel Cron + GitHub Actions. CRON_SECRET whitespace incident Dec 2026 - env values must have no stray whitespace.

## Where things live
| Path | What |
|---|---|
| `src/app/(site)/` | Public site routes |
| `src/app/(admin)/` | Admin/POS routes |
| `src/app/api/` | API routes incl. cron/health |
| `src/app/offline/` | Offline/PWA page |
| `src/components/site/` | Site components |
| `src/components/admin/` | Admin components |
| `src/lib/` | Shared logic, `src/lib/schemas/` Zod schemas, money/contrast helpers; `permissions.ts` = roles/granular perms (`customer|cashier|manager|admin|custom` presets), `users-admin.ts` = Admin→Usuarios serialization |
| `src/app/(admin)/admin/users/` + `/api/admin/users` | User management: server-side search/filter/pagination (table on desktop, cards on mobile), change role/permissions, block/unblock (`isBlocked` also denies sign-in, online orders, comments). Needs `users` permission; last-admin + no-self-edit guards. **Migration applied to prod 2026-12-24** |
| `src/app/(admin)/admin/page.tsx` | Admin "Hoy" home: permission-filtered cards (pedidos por atender, caja, ventas hoy, programados, comentarios bajos, agotados, personas). **Vercel prod branch = `master`** (changed 2026-12-24; pushes auto-deploy) |
| `src/components/admin/ConfirmDialog.tsx`, `undoToast.tsx`, `src/lib/api-errors.ts` | Shared P0 patterns: one confirm dialog for all destructive actions, undo toasts, Spanish error mapping (APIs also send Spanish messages now) |
| `src/data/` | Static data |
| `src/types/`, `src/utils/` | Types and utilities |
| `src/generated/prisma/` | Generated Prisma client - do not hand-edit |
| `prisma/` | Schema/migrations; `prisma.config.ts` at root |
| `scripts/` | Build helpers incl. `generate-sw.mjs` (service worker) |
| `docs/` | Project docs |

## Commands
- `npm run dev` (detached only)
- `npm run typecheck` / `npm run lint` / `npm test`
- `npm run build` (prisma generate + SW + next build)

## Gotchas
- UI changes require visual + workflow verification per AGENTS.md (screenshots 320-1440, overflow 0, contrast >=4.5:1, terracotta-deep for text).
- Next 16 breaking changes: read `node_modules/next/dist/docs/` before coding (see AGENTS.md block).
- Never print secrets/session values.
